import unittest
from cipher_engine import (
    caesar_transform,
    rot13,
    atbash_transform,
    vigenere_transform,
    calculate_frequencies,
    smart_crack_caesar
)

class TestCipherEngine(unittest.TestCase):

    def test_caesar_encrypt_basic(self):
        self.assertEqual(caesar_transform("Hello, World!", 3, 'encrypt'), "Khoor, Zruog!")
        self.assertEqual(caesar_transform("abc XYZ", 1, 'encrypt'), "bcd YZA")

    def test_caesar_decrypt_basic(self):
        self.assertEqual(caesar_transform("Khoor, Zruog!", 3, 'decrypt'), "Hello, World!")
        self.assertEqual(caesar_transform("bcd YZA", 1, 'decrypt'), "abc XYZ")

    def test_caesar_digit_shifting(self):
        self.assertEqual(caesar_transform("Pin: 1239", 3, 'encrypt', shift_digits=True), "Slq: 4562")
        self.assertEqual(caesar_transform("Slq: 4562", 3, 'decrypt', shift_digits=True), "Pin: 1239")
        self.assertEqual(caesar_transform("Pin: 1239", 3, 'encrypt', shift_digits=False), "Slq: 1239")

    def test_caesar_large_and_negative_shifts(self):
        self.assertEqual(caesar_transform("Hello", 29, 'encrypt'), caesar_transform("Hello", 3, 'encrypt'))
        self.assertEqual(caesar_transform("Hello", -3, 'encrypt'), caesar_transform("Hello", 3, 'decrypt'))

    def test_rot13(self):
        msg = "The quick brown fox jumps over the lazy dog"
        encrypted = rot13(msg)
        self.assertEqual(rot13(encrypted), msg)

    def test_atbash(self):
        self.assertEqual(atbash_transform("ABCxyz"), "ZYXcba")
        self.assertEqual(atbash_transform("Hello World! 123"), "Svool Dliow! 123")

    def test_vigenere(self):
        plaintext = "ATTACKATDAWN"
        key = "LEMON"
        encrypted = vigenere_transform(plaintext, key, 'encrypt')
        self.assertEqual(encrypted, "LXFOPVEFRNHR")
        decrypted = vigenere_transform(encrypted, key, 'decrypt')
        self.assertEqual(decrypted, plaintext)

    def test_smart_crack_caesar(self):
        secret_message = "This is a secret message that needs to be decrypted properly with full words."
        shift = 7
        ciphertext = caesar_transform(secret_message, shift, 'encrypt')
        candidates = smart_crack_caesar(ciphertext)
        self.assertGreater(len(candidates), 0)
        best_candidate = candidates[0]
        self.assertEqual(best_candidate['shift'], 7)
        self.assertEqual(best_candidate['text'], secret_message)

    def test_calculate_frequencies(self):
        text = "AAAAABBBCC"
        freq = calculate_frequencies(text)
        self.assertEqual(freq['total_letters'], 10)
        self.assertEqual(freq['letters']['A']['count'], 5)
        self.assertEqual(freq['letters']['A']['percentage'], 50.0)


class TestAppSecurityAndAPI(unittest.TestCase):

    def setUp(self):
        from CaesarCipher import app
        self.app = app
        self.client = app.test_client()

    def test_debug_mode_disabled_and_cookie_flags(self):
        self.assertFalse(self.app.debug)
        self.assertTrue(self.app.config['SESSION_COOKIE_HTTPONLY'])
        self.assertEqual(self.app.config['SESSION_COOKIE_SAMESITE'], 'Lax')
        self.assertTrue(bool(self.app.config['SECRET_KEY']))

    def test_security_headers_on_index_and_api(self):
        res = self.client.get('/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.headers.get('X-Content-Type-Options'), 'nosniff')
        self.assertEqual(res.headers.get('X-Frame-Options'), 'DENY')
        self.assertEqual(res.headers.get('Referrer-Policy'), 'strict-origin-when-cross-origin')
        self.assertEqual(res.headers.get('Cross-Origin-Opener-Policy'), 'same-origin')
        self.assertEqual(res.headers.get('Cross-Origin-Resource-Policy'), 'same-origin')
        self.assertIn("default-src 'self'", res.headers.get('Content-Security-Policy', ''))
        self.assertIn("frame-ancestors 'none'", res.headers.get('Content-Security-Policy', ''))

        api_res = self.client.post(
            '/api/transform',
            json={'text': 'Hello', 'algorithm': 'caesar', 'action': 'encrypt', 'shift': 3},
            environ_base={'REMOTE_ADDR': '10.0.0.1'}
        )
        self.assertEqual(api_res.status_code, 200)
        self.assertEqual(api_res.headers.get('Cache-Control'), 'no-store')

    def test_cors_allows_configured_and_blocks_unknown_origin(self):
        ok_res = self.client.post(
            '/api/transform',
            json={'text': 'Hello'},
            headers={'Origin': 'http://127.0.0.1:5000'},
            environ_base={'REMOTE_ADDR': '10.0.0.2'}
        )
        self.assertEqual(ok_res.headers.get('Access-Control-Allow-Origin'), 'http://127.0.0.1:5000')

        bad_res = self.client.post(
            '/api/transform',
            json={'text': 'Hello'},
            headers={'Origin': 'https://evil.example'},
            environ_base={'REMOTE_ADDR': '10.0.0.2'}
        )
        self.assertIsNone(bad_res.headers.get('Access-Control-Allow-Origin'))

    def test_api_functional_endpoints(self):
        t_res = self.client.post(
            '/api/transform',
            json={'text': 'Hello, World!', 'algorithm': 'caesar', 'action': 'encrypt', 'shift': 3},
            environ_base={'REMOTE_ADDR': '10.0.0.3'}
        )
        self.assertEqual(t_res.status_code, 200)
        self.assertEqual(t_res.get_json()['result'], 'Khoor, Zruog!')

        encrypted_msg = caesar_transform('Hello, World! This is a secret message.', 3, 'encrypt')
        b_res = self.client.post(
            '/api/brute-force',
            json={'message': encrypted_msg, 'shift_digits': True},
            environ_base={'REMOTE_ADDR': '10.0.0.3'}
        )
        self.assertEqual(b_res.status_code, 200)
        self.assertEqual(b_res.get_json()['candidates'][0]['shift'], 3)

        f_res = self.client.post(
            '/api/frequency',
            json={'text': 'AAABBC'},
            environ_base={'REMOTE_ADDR': '10.0.0.3'}
        )
        self.assertEqual(f_res.status_code, 200)
        self.assertEqual(f_res.get_json()['total_letters'], 6)

    def test_api_input_validation_and_size_limits(self):
        res_media = self.client.post('/api/transform', data='{"text":"hi"}', content_type='text/plain', environ_base={'REMOTE_ADDR': '10.0.0.4'})
        self.assertEqual(res_media.status_code, 415)

        res_list = self.client.post('/api/transform', json=['not', 'a', 'dict'], environ_base={'REMOTE_ADDR': '10.0.0.4'})
        self.assertEqual(res_list.status_code, 400)

        res_alg = self.client.post('/api/transform', json={'text': 'hi', 'algorithm': 'unknown'}, environ_base={'REMOTE_ADDR': '10.0.0.4'})
        self.assertEqual(res_alg.status_code, 400)

        res_bool_shift = self.client.post('/api/transform', json={'text': 'hi', 'shift': True}, environ_base={'REMOTE_ADDR': '10.0.0.4'})
        self.assertEqual(res_bool_shift.status_code, 400)

        res_oversize = self.client.post('/api/transform', json={'text': 'A' * 100001}, environ_base={'REMOTE_ADDR': '10.0.0.4'})
        self.assertEqual(res_oversize.status_code, 400)

        res_413 = self.client.post(
            '/api/transform',
            data='{"text":"' + ('A' * (260 * 1024)) + '"}',
            content_type='application/json',
            environ_base={'REMOTE_ADDR': '10.0.0.4'}
        )
        self.assertEqual(res_413.status_code, 413)

    def test_rate_limiting_enforced(self):
        statuses = []
        for _ in range(65):
            r = self.client.post(
                '/api/frequency',
                json={'text': 'test'},
                environ_base={'REMOTE_ADDR': '10.0.0.99'}
            )
            statuses.append(r.status_code)
        self.assertIn(429, statuses)

    def test_env_validation_helpers(self):
        import os
        from unittest.mock import patch
        from CaesarCipher import _resolve_secret_key, _parse_port

        with patch.dict(os.environ, {'SECRET_KEY': 'replace-with-a-random-64-char-hex-string'}):
            key = _resolve_secret_key()
            self.assertNotEqual(key, 'replace-with-a-random-64-char-hex-string')
            self.assertGreaterEqual(len(key), 32)

        with patch.dict(os.environ, {'FLASK_PORT': '99999'}):
            self.assertEqual(_parse_port(5000), 5000)

        with patch.dict(os.environ, {'FLASK_PORT': '8080'}):
            self.assertEqual(_parse_port(5000), 8080)


if __name__ == '__main__':
    unittest.main()
