import string
from collections import Counter
from typing import Dict, List, Any

ENGLISH_FREQUENCIES: Dict[str, float] = {
    'A': 8.2, 'B': 1.5, 'C': 2.8, 'D': 4.3, 'E': 12.7, 'F': 2.2, 'G': 2.0,
    'H': 6.1, 'I': 7.0, 'J': 0.15, 'K': 0.77, 'L': 4.0, 'M': 2.4, 'N': 6.7,
    'O': 7.5, 'P': 1.9, 'Q': 0.095, 'R': 6.0, 'S': 6.3, 'T': 9.1, 'U': 2.8,
    'V': 0.98, 'W': 2.4, 'X': 0.15, 'Y': 2.0, 'Z': 0.074
}

COMMON_ENGLISH_WORDS = {
    'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on',
    'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we',
    'say', 'her', 'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their',
    'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'when',
    'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take', 'people', 'into',
    'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other', 'than', 'then', 'now',
    'look', 'only', 'come', 'its', 'over', 'think', 'also', 'back', 'after', 'use', 'two',
    'how', 'our', 'work', 'first', 'well', 'way', 'even', 'new', 'want', 'because', 'any',
    'these', 'give', 'day', 'most', 'us', 'is', 'are', 'was', 'were', 'has', 'had', 'been',
    'am', 'cipher', 'secret', 'message'
}


def caesar_transform(text: str, shift: int, action: str = 'encrypt', shift_digits: bool = True) -> str:
    try:
        shift = int(shift)
    except (ValueError, TypeError):
        shift = 0
    if action.lower() == 'decrypt':
        shift = -shift

    out = []
    for ch in text:
        if ch.isalpha():
            base = ord('A') if ch.isupper() else ord('a')
            out.append(chr((ord(ch) - base + shift) % 26 + base))
        elif shift_digits and ch.isdigit():
            out.append(chr((ord(ch) - 48 + shift) % 10 + 48))
        else:
            out.append(ch)
    return "".join(out)


def rot13(text: str) -> str:
    return caesar_transform(text, shift=13, action='encrypt', shift_digits=False)


def atbash_transform(text: str) -> str:
    return "".join(
        chr(90 - (ord(c) - 65)) if 'A' <= c <= 'Z'
        else (chr(122 - (ord(c) - 97)) if 'a' <= c <= 'z' else c)
        for c in text
    )


def vigenere_transform(text: str, key: str, action: str = 'encrypt') -> str:
    clean_key = [c.upper() for c in (key or '') if c.isalpha()]
    if not clean_key:
        return text

    sign = -1 if action.lower() == 'decrypt' else 1
    out, key_idx, key_len = [], 0, len(clean_key)
    for ch in text:
        if ch.isalpha():
            k_shift = sign * (ord(clean_key[key_idx % key_len]) - 65)
            base = ord('A') if ch.isupper() else ord('a')
            out.append(chr((ord(ch) - base + k_shift) % 26 + base))
            key_idx += 1
        else:
            out.append(ch)
    return "".join(out)


def calculate_frequencies(text: str) -> Dict[str, Any]:
    letters = [c.upper() for c in text if c.isalpha()]
    total = len(letters)
    counts = Counter(letters)
    analysis = {
        letter: {
            'count': counts.get(letter, 0),
            'percentage': round((counts.get(letter, 0) / total * 100) if total else 0.0, 2),
            'expected': ENGLISH_FREQUENCIES[letter]
        }
        for letter in string.ascii_uppercase
    }
    return {'total_letters': total, 'letters': analysis}


def calculate_chi_squared(text: str) -> float:
    letters = [c.upper() for c in text if c.isalpha()]
    n = len(letters)
    if not n:
        return 99999.0
    counts = Counter(letters)
    return sum(
        ((counts.get(l, 0) - n * (pct / 100.0)) ** 2) / (n * (pct / 100.0))
        for l, pct in ENGLISH_FREQUENCIES.items() if pct > 0
    )


def count_dictionary_words(text: str) -> int:
    words = "".join(c if c.isalnum() else " " for c in text.lower()).split()
    return sum(1 for w in words if w in COMMON_ENGLISH_WORDS)


def smart_crack_caesar(ciphertext: str, shift_digits: bool = True) -> List[Dict[str, Any]]:
    if not ciphertext.strip():
        return []

    candidates = []
    for shift in range(1, 26):
        decrypted = caesar_transform(ciphertext, shift=shift, action='decrypt', shift_digits=shift_digits)
        chi2 = calculate_chi_squared(decrypted)
        word_count = count_dictionary_words(decrypted)
        candidates.append({
            'shift': shift,
            'text': decrypted,
            'chi2': round(chi2, 2),
            'word_count': word_count,
            'adjusted_score': chi2 / (1.0 + word_count * 2.5)
        })

    candidates.sort(key=lambda x: x['adjusted_score'])
    best = candidates[0]['adjusted_score']
    span = max(max(c['adjusted_score'] for c in candidates) - best, 1e-5)

    for idx, c in enumerate(candidates, start=1):
        norm = 1.0 - ((c['adjusted_score'] - best) / span)
        c['confidence'] = round(max(5.0, min(99.0, norm * 99.0)), 1)
        c['rank'] = idx
    return candidates


def dispatch_cipher(text: str, algorithm: str = 'caesar', action: str = 'encrypt', shift: int = 3, shift_digits: bool = True, key: str = 'CIPHER') -> str:
    alg = (algorithm or 'caesar').strip().lower()
    if alg == 'caesar':
        return caesar_transform(text, shift=shift, action=action, shift_digits=shift_digits)
    if alg == 'rot13':
        return rot13(text)
    if alg == 'atbash':
        return atbash_transform(text)
    if alg == 'vigenere':
        return vigenere_transform(text, key=key, action=action)
    return text
