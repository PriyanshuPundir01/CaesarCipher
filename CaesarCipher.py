import sys
import os
import secrets
import argparse
import webbrowser

if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from dotenv import load_dotenv
from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from werkzeug.exceptions import HTTPException

from cipher_engine import (
    dispatch_cipher,
    calculate_frequencies,
    smart_crack_caesar
)

load_dotenv()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MAX_TEXT_LENGTH = 100_000
MAX_KEY_LENGTH = 256
ALLOWED_ALGORITHMS = frozenset({'caesar', 'rot13', 'atbash', 'vigenere'})
ALLOWED_ACTIONS = frozenset({'encrypt', 'decrypt'})
DEFAULT_CORS_ORIGINS = ['http://127.0.0.1:5000', 'http://localhost:5000']
CSP_POLICY = (
    "default-src 'self'; script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com; "
    "font-src 'self' https://fonts.gstatic.com https://cdnjs.cloudflare.com; "
    "img-src 'self' data:; connect-src 'self'; object-src 'none'; "
    "base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
)


def _env_bool(name: str, default: bool = False) -> bool:
    val = os.environ.get(name)
    return default if val is None else val.strip().lower() in {'1', 'true', 'yes', 'on'}


def _resolve_secret_key() -> str:
    raw = (os.environ.get('SECRET_KEY') or '').strip()
    if raw and raw != 'replace-with-a-random-64-char-hex-string' and len(raw) >= 16:
        return raw
    if raw:
        print("Warning: Ignoring weak/placeholder SECRET_KEY; generated ephemeral key.", file=sys.stderr)
    return secrets.token_hex(32)


def _parse_port(default: int = 5000) -> int:
    raw = os.environ.get('FLASK_PORT')
    if raw is None or not raw.strip():
        return default
    try:
        port = int(raw)
        if 1 <= port <= 65535:
            return port
    except ValueError:
        pass
    print(f"Warning: Invalid FLASK_PORT '{raw}'; falling back to {default}.", file=sys.stderr)
    return default


def _parse_cors_origins() -> list[str]:
    origins = [
        o.strip() for o in os.environ.get('CORS_ORIGINS', '').split(',')
        if o.strip() and o.strip() != '*' and o.strip().startswith(('http://', 'https://'))
    ]
    if origins:
        return origins
    vercel_origins = [
        f"https://{os.environ[var].strip()}"
        for var in ('VERCEL_URL', 'VERCEL_BRANCH_URL', 'VERCEL_PROJECT_PRODUCTION_URL')
        if os.environ.get(var, '').strip()
    ]
    return DEFAULT_CORS_ORIGINS + vercel_origins


app = Flask(__name__, template_folder=os.path.join(BASE_DIR, 'templates'), static_folder=os.path.join(BASE_DIR, 'static'))
app.config.update(
    SECRET_KEY=_resolve_secret_key(),
    DEBUG=False,
    PROPAGATE_EXCEPTIONS=False,
    MAX_CONTENT_LENGTH=256 * 1024,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE='Lax',
    SESSION_COOKIE_SECURE=_env_bool('SESSION_COOKIE_SECURE', False),
    JSON_SORT_KEYS=False,
)

CORS(app, resources={r'/api/*': {
    'origins': _parse_cors_origins(),
    'methods': ['POST', 'OPTIONS'],
    'allow_headers': ['Content-Type'],
    'supports_credentials': False,
}})

limiter = Limiter(
    key_func=get_remote_address,
    app=app,
    default_limits=[os.environ.get('RATE_LIMIT_DAILY', '500 per day'), os.environ.get('RATE_LIMIT_MINUTE', '120 per minute')],
    default_limits_exempt_when=lambda: request.endpoint == 'static',
    storage_uri='memory://',
    headers_enabled=True,
)


@app.after_request
def add_security_headers(response):
    response.headers.update({
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Permissions-Policy': 'geolocation=(), microphone=(), camera=(), payment=(), usb=()',
        'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Content-Security-Policy': CSP_POLICY,
    })
    if request.is_secure:
        response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
    if request.path.startswith('/api/'):
        response.headers['Cache-Control'] = 'no-store'
        response.headers['Pragma'] = 'no-cache'
    return response


def _err(message: str, code: int):
    return jsonify({'error': message}), code


def _json_body():
    if not request.is_json:
        return None, _err('Content-Type must be application/json.', 415)
    data = request.get_json(silent=True)
    return (data, None) if isinstance(data, dict) else (None, _err('Invalid JSON object payload.', 400))


def _val_str(val, name: str, max_len: int = MAX_TEXT_LENGTH):
    if not isinstance(val, str):
        return None, _err(f"'{name}' must be a string.", 400)
    if len(val) > max_len:
        return None, _err(f"'{name}' exceeds maximum length of {max_len}.", 400)
    return val, None


@app.errorhandler(413)
def handle_413(_e):
    return _err('Request payload too large.', 413)


@app.errorhandler(429)
def handle_429(_e):
    return _err('Rate limit exceeded. Please try again later.', 429)


@app.errorhandler(HTTPException)
def handle_http(e):
    return _err(e.description or 'Request error.', e.code or 400) if request.path.startswith('/api/') else e


@app.errorhandler(Exception)
def handle_500(_e):
    return _err('An unexpected internal error occurred.', 500) if request.path.startswith('/api/') else ('Internal Server Error', 500)


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/api/transform', methods=['POST'])
@limiter.limit('60 per minute')
def api_transform():
    data, err = _json_body()
    if err:
        return err

    text, err = _val_str(data.get('text', ''), 'text')
    if err:
        return err
    alg_raw, err = _val_str(data.get('algorithm', 'caesar'), 'algorithm', 32)
    if err:
        return err
    act_raw, err = _val_str(data.get('action', 'encrypt'), 'action', 32)
    if err:
        return err
    key, err = _val_str(data.get('key', 'CIPHER'), 'key', MAX_KEY_LENGTH)
    if err:
        return err

    algorithm, action = alg_raw.strip().lower(), act_raw.strip().lower()
    if algorithm not in ALLOWED_ALGORITHMS:
        return _err('Unsupported cipher algorithm.', 400)
    if action not in ALLOWED_ACTIONS:
        return _err("Invalid action. Use 'encrypt' or 'decrypt'.", 400)

    shift_raw = data.get('shift', 3)
    if isinstance(shift_raw, bool):
        return _err("'shift' must be an integer.", 400)
    try:
        shift = int(shift_raw)
    except (ValueError, TypeError):
        return _err("'shift' must be an integer.", 400)
    if not -10_000 <= shift <= 10_000:
        return _err("'shift' is out of allowed bounds.", 400)

    shift_digits = data.get('shift_digits', True)
    if not isinstance(shift_digits, bool):
        return _err("'shift_digits' must be a boolean.", 400)

    result = dispatch_cipher(text, algorithm=algorithm, action=action, shift=shift, shift_digits=shift_digits, key=key)
    return jsonify({'result': result, 'algorithm': algorithm, 'action': action, 'length': len(result)})


@app.route('/api/brute-force', methods=['POST'])
@limiter.limit('60 per minute')
def api_brute_force():
    data, err = _json_body()
    if err:
        return err
    message, err = _val_str(data.get('message', ''), 'message')
    if err:
        return err
    shift_digits = data.get('shift_digits', True)
    if not isinstance(shift_digits, bool):
        return _err("'shift_digits' must be a boolean.", 400)
    return jsonify({'message_length': len(message), 'candidates': smart_crack_caesar(message, shift_digits=shift_digits)})


@app.route('/api/frequency', methods=['POST'])
@limiter.limit('60 per minute')
def api_frequency():
    data, err = _json_body()
    if err:
        return err
    text, err = _val_str(data.get('text', ''), 'text')
    if err:
        return err
    return jsonify(calculate_frequencies(text))


def run_cli():
    parser = argparse.ArgumentParser(description="Caesar Cipher CLI Tool")
    parser.add_argument('--cli', action='store_true')
    parser.add_argument('-e', '--encrypt', action='store_true')
    parser.add_argument('-d', '--decrypt', action='store_true')
    parser.add_argument('-c', '--crack', action='store_true')
    parser.add_argument('-k', '--key', type=int, default=3)
    parser.add_argument('-m', '--message', type=str)
    parser.add_argument('-a', '--algorithm', choices=['caesar', 'rot13', 'atbash', 'vigenere'], default='caesar')
    parser.add_argument('--vkey', type=str, default='KEY')
    parser.add_argument('--no-digits', action='store_true')
    args = parser.parse_args()

    if not (args.cli or args.encrypt or args.decrypt or args.crack):
        return False

    message = args.message
    if not message:
        print("Enter message: ", end="", flush=True)
        message = sys.stdin.read().strip()

    shift_digits = not args.no_digits
    if args.crack:
        print("\nAnalyzing ciphertext with Chi-Squared cryptanalysis...\n" + "=" * 60)
        candidates = smart_crack_caesar(message, shift_digits=shift_digits)
        if not candidates:
            print("No text provided to crack.")
            return True
        best = candidates[0]
        print(f"Best Match: Shift +{best['shift']} (Confidence: {best['confidence']}%, chi2: {best['chi2']})")
        print(f"Decrypted: {best['text']}\n" + "-" * 60 + "\nTop 5 Candidates:")
        for c in candidates[:5]:
            print(f"  [#{c['rank']}] Shift +{c['shift']:02d} ({c['confidence']}% conf): {c['text'][:60]}...")
        return True

    action = 'decrypt' if args.decrypt else 'encrypt'
    result = dispatch_cipher(message, algorithm=args.algorithm, action=action, shift=args.key, shift_digits=shift_digits, key=args.vkey)
    print(f"\n[Result ({action.upper()} - {args.algorithm.upper()})]:\n{result}")
    return True


if __name__ == '__main__':
    if len(sys.argv) > 1 and run_cli():
        sys.exit(0)

    host = (os.environ.get('FLASK_HOST') or '127.0.0.1').strip()
    if not host or any(ch.isspace() for ch in host):
        host = '127.0.0.1'
    port = _parse_port(5000)

    print("=" * 60 + f"\nStarting Caesar Cipher Studio at: http://{host}:{port}\n" + "=" * 60)
    if not _env_bool('NO_BROWSER', False):
        try:
            webbrowser.open(f"http://{host}:{port}")
        except Exception:
            pass

    app.run(debug=_env_bool('FLASK_DEBUG', False), use_reloader=False, host=host, port=port)
