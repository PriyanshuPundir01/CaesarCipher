<div align="center">

<h1 style="font-family: 'Cooper Black', 'Arial Black', serif; font-size: 4rem; letter-spacing: 2px; color: #06b6d4; margin-bottom: 2px; text-shadow: 0 0 25px rgba(6, 182, 212, 0.45);">
  🛡️ CAESARCIPHER 🛡️
</h1>

<h3 style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; font-weight: 500; color: #10b981; margin-top: 6px; letter-spacing: 0.8px;">
  ◈ <i>Interactive Cryptography Studio &amp; Chi-Squared Code-Breaking Suite</i> ◈
</h3>

<br/>

[![Python](https://img.shields.io/badge/Python-3.8%2B-06b6d4?style=for-the-badge&logo=python&logoColor=0a0c10)](https://python.org)
[![Flask](https://img.shields.io/badge/Server-Flask_3.1%2B-10b981?style=for-the-badge&logo=flask&logoColor=0a0c10)](https://flask.palletsprojects.com/)
[![Cryptanalysis](https://img.shields.io/badge/Engine-Chi--Squared_%CF%87%C2%B2-6366f1?style=for-the-badge&logo=affinitydesigner&logoColor=ffffff)](#04-cryptanalysis--cipher-logic)
[![Hardened](https://img.shields.io/badge/Security-CSP_%2B_Rate_Limit-f59e0b?style=for-the-badge&logo=shield&logoColor=0a0c10)](#08-security-architecture)
[![Tests](https://img.shields.io/badge/Unit_Tests-15%2F15_Passing-10b981?style=for-the-badge&logo=checkmarx&logoColor=0a0c10)](#06-quick-start)
[![License: MIT](https://img.shields.io/badge/License-MIT-a78bfa?style=for-the-badge&logo=open-source-initiative&logoColor=0a0c10)](LICENSE)

<br/>

<p align="center" style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.05rem;">
  <b>✦ <a href="#01-system-overview">Overview</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#02-live-studio-preview">Studio Preview</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#03-cipher-capabilities--metrics">Capabilities</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#04-cryptanalysis--cipher-logic">Cipher Logic</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#05-system-architecture">Architecture</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#06-quick-start">Quick Start</a> ✦</b> &nbsp;•&nbsp;
  <b>✦ <a href="#07-rest-api-endpoints">API Endpoints</a> ✦</b>
</p>

---

</div>

<h2 id="01-system-overview" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🌌 01. System Overview</h2>

<p style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.05rem; line-height: 1.7;">
<b>CaesarCipher</b> is a modern classical cryptography workstation and statistical cryptanalysis tool built with <b>Python</b>, <b>Flask</b>, and <b>Vanilla JavaScript</b>. It pairs a 0ms client-side transformation studio—complete with a draggable rotary cipher disk, live A–Z mapping strip, step-by-step character breakdown, and letter frequency chart—with a hardened Flask REST API and terminal CLI on port <code>5000</code>.
</p>

```
  ┌─────────────────────────┐      ┌─────────────────────────┐      ┌─────────────────────────┐
  │ 🎛️  Interactive Studio  │ ──❯  │⚙️  cipher_engine.py    │ ──❯  │ 🛡️  Hardened Flask API  │
  │     (Wheel + Live Map)  │      │    (Ciphers & χ² Crack) │      │     (127.0.0.1:5000)    │
  └─────────────────────────┘      └─────────────────────────┘      └─────────────────────────┘
```

> [!NOTE]
> **Dual-Mode Execution**: Run the full interactive web workstation in your browser or execute encryption, decryption, and Chi-Squared cryptanalysis directly in your terminal via `--cli`.

---

<h2 id="02-live-studio-preview" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">📸 02. Live Studio Preview</h2>

<div align="center">

<kbd>
  <img src="screenshot.png" alt="CaesarCipher Interactive Cryptography Studio" width="92%" style="border-radius: 8px; border: 2px solid #06b6d4; box-shadow: 0 0 30px rgba(6, 182, 212, 0.25);" />
</kbd>

<br/>
<sub style="font-family: 'Bookman Old Style', 'URW Bookman', serif;"><b>◈ Figure 1.0:</b> Live Workstation featuring the draggable rotary Cipher Disk, A–Z Substitution Strip, and real-time Plaintext/Ciphertext panels.</sub>

</div>

---

<h2 id="03-cipher-capabilities--metrics" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">📊 03. Cipher Capabilities &amp; Metrics</h2>

### 🥧 Reference English Distribution (Top Letters)
```mermaid
pie title Standard English Letter Frequency Share (Top Group vs. Rest)
    "E (12.7%)" : 12.7
    "T (9.1%)" : 9.1
    "A (8.2%)" : 8.2
    "O (7.5%)" : 7.5
    "I (7.0%)" : 7.0
    "N (6.7%)" : 6.7
    "S (6.3%)" : 6.3
    "H (6.1%)" : 6.1
    "R (6.0%)" : 6.0
    "Other 17 Letters (30.4%)" : 30.4
```

### 🛰️ Suite Modules
```mermaid
pie title Application Feature Breakdown
    "Workstation (Wheel, Map, Steps, File I/O)" : 40
    "Smart Cracker (χ² + Word Heuristics)" : 25
    "Frequency Analyzer (Canvas + IoC)" : 20
    "CLI & Hardened Flask REST API" : 15
```

---

<h2 id="04-cryptanalysis--cipher-logic" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🔍 04. Cryptanalysis &amp; Cipher Logic</h2>

<p style="font-family: 'Bookman Old Style', 'URW Bookman', serif; font-size: 1.02rem;">
Every transformation is handled uniformly across the web studio, REST API, and CLI via <code>dispatch_cipher()</code>:
</p>

| Algorithm | Mathematical Formula | Digit Shifting (0–9) | Key Type |
| :--- | :--- | :---: | :--- |
| **Caesar Cipher** | $E_n(x) = (x + n) \bmod 26$ | Optional (`shift_digits`) | Integer shift `n` |
| **ROT13** | $E_{13}(x) = (x + 13) \bmod 26$ | No | Fixed `+13` (self-inverse) |
| **Atbash Cipher** | $E(x) = 25 - x$ | No | Alphabet mirror (`A ↔ Z`) |
| **Vigenère Cipher** | $E_k(x_i) = (x_i + k_{i \bmod m}) \bmod 26$ | No | Alphabetic keyword |

### 🧠 Chi-Squared ($\chi^2$) Smart Cracker
To break unknown Caesar ciphertexts without a key, `smart_crack_caesar()` tests all **25 shift permutations**, measures statistical distance against standard English letter frequencies, and rewards dictionary word matches:

$$\chi^2 = \sum_{i=A}^{Z} \frac{(O_i - E_i)^2}{E_i} \qquad\text{adjusted\_score} = \frac{\chi^2}{1 + 2.5 \cdot \text{word\_count}}$$

> [!TIP]
> **Peak → E Alignment**: In the Frequency tab, click **Guess Shift (Peak → E)** to map the most frequent ciphertext letter directly to `E` and test that shift in the Workstation.

---

<h2 id="05-system-architecture" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🧬 05. System Architecture</h2>

```mermaid
flowchart TD
    subgraph Client ["BROWSER WORKSTATION : VANILLA JS"]
        A["Text Input / .txt Drop / Share Hash"] --> B["Sanitizer & Live Transform"]
        B --> C["Rotary Wheel & A-Z Map Canvas"]
        B --> D["Step-by-Step & Frequency Chart"]
        A -->|POST /api/brute-force| E["Smart Cracker Table"]
    end

    subgraph Server ["FLASK SERVER : 127.0.0.1:5000"]
        F["Security Headers + CORS + Limiter"] --> G["JSON Validator & Bounds Check"]
        G --> H["cipher_engine.py"]
        H -->|JSON Response + no-store| Client
    end

    style Client fill:#0a0c10,stroke:#06b6d4,stroke-width:2px,color:#06b6d4
    style Server fill:#0a0c10,stroke:#10b981,stroke-width:2px,color:#10b981
    style H fill:#0a0c10,stroke:#6366f1,stroke-width:2px,color:#6366f1
```

---

<h2 id="06-quick-start" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🚀 06. Quick Start</h2>

### 📋 Installation &amp; Web Launch
```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Optional: configure environment variables
cp .env.example .env

# 3. Launch the web studio at http://127.0.0.1:5000
python CaesarCipher.py
```

### 💻 Terminal CLI Mode
```bash
# Encrypt with Caesar shift +7
python CaesarCipher.py --cli -e -k 7 -m "Secret Operation 123"

# Decrypt with Caesar shift -7
python CaesarCipher.py --cli -d -k 7 -m "Zljyla Vwlyhapvu 890"

# Auto-crack unknown ciphertext
python CaesarCipher.py --cli -c -m "Zljyla Vwlyhapvu 890"

# ROT13, Atbash, and Vigenere
python CaesarCipher.py --cli -a rot13 -m "Hello World"
python CaesarCipher.py --cli -a atbash -m "Hello World"
python CaesarCipher.py --cli -a vigenere --vkey SECRET -m "ATTACK AT DAWN"
```

### 🧪 Unit &amp; Security Tests
```bash
python -m unittest -v tests/test_cipher.py
```

---

<h2 id="07-rest-api-endpoints" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🔌 07. REST API Endpoints</h2>

All `/api/*` endpoints require `Content-Type: application/json`, enforce payload bounds (`MAX_TEXT_LENGTH = 100,000`, `MAX_CONTENT_LENGTH = 256 KB`), and are rate-limited (`60 per minute` per route).

<details open>
<summary><b>⚡ <code>POST /api/transform</code> — Encrypt or Decrypt Text</b></summary>

```json
{
  "text": "Hello, World!",
  "algorithm": "caesar",
  "action": "encrypt",
  "shift": 3,
  "shift_digits": true,
  "key": "CIPHER"
}
```

Response:
```json
{
  "result": "Khoor, Zruog!",
  "algorithm": "caesar",
  "action": "encrypt",
  "length": 13
}
```
</details>

<details open>
<summary><b>🔓 <code>POST /api/brute-force</code> — Chi-Squared Smart Cracker</b></summary>

```json
{
  "message": "Khoor, Zruog!",
  "shift_digits": true
}
```

Returns all 25 ranked shift candidates with `shift`, `text`, `chi2`, `word_count`, `confidence`, and `rank`.
</details>

<details open>
<summary><b>📈 <code>POST /api/frequency</code> — Letter Frequency Analysis</b></summary>

```json
{
  "text": "Experience is the teacher of all things."
}
```

Returns `total_letters` and per-letter `count`, `percentage`, and standard English `expected` frequencies (`A`–`Z`).
</details>

---

<h2 id="08-security-architecture" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🛡️ 08. Security Architecture</h2>

| Control | Implementation |
| :--- | :--- |
| **HTTP Security Headers** | `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, and `Cache-Control: no-store` on `/api/*`. |
| **Rate Limiting &amp; CORS** | `Flask-Limiter` per-IP throttling (`60/min` per API endpoint) and `Flask-Cors` locked to configured local origins (`http://127.0.0.1:5000`, `http://localhost:5000`). |
| **Input &amp; DOM Sanitization** | Strict JSON schema/type validation (`400`/`413`/`415` JSON errors), `escapeHtml()` escaping, URL share hash &amp; `localStorage` whitelisting, and 1 MB `.txt` upload checks. |
| **Server Hardening** | Debug mode off by default (`FLASK_DEBUG=false`), bound to `127.0.0.1`, random runtime `SECRET_KEY` fallback, and `HttpOnly` / `SameSite=Lax` cookie defaults. |

---

<h2 id="09-project-structure" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">🗂️ 09. Project Structure</h2>

```text
CaesarCipher/
├── CaesarCipher.py        # Hardened Flask server, REST API & CLI entry point
├── cipher_engine.py       # Cipher algorithms, frequency & Chi-Squared cracker
├── templates/index.html   # Studio HTML template
├── static/
│   ├── css/style.css      # Compacted dark/light theme styles
│   └── js/app.js          # Sanitized client UI, wheel & frequency canvas logic
├── tests/test_cipher.py   # Cipher engine & API security test suite (15 tests)
├── .env.example           # Environment configuration template
├── .gitignore             # Excludes .env, caches, and local artifacts
├── requirements.txt       # Python dependencies
├── LICENSE                # MIT License
└── screenshot.png         # Studio preview screenshot
```

---

<h2 id="10-license" style="font-family: 'Bookman Old Style', 'URW Bookman', 'Georgia', serif; color: #06b6d4;">📜 10. License</h2>

Distributed under the **[MIT License](LICENSE)**. See `LICENSE` for full terms.

<div align="center">

---

⭐ **Star this repository if you find CaesarCipher helpful!** ⭐

</div>
