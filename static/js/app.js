const ENGLISH_REF_FREQUENCIES = {
    A: 8.2, B: 1.5, C: 2.8, D: 4.3, E: 12.7, F: 2.2, G: 2.0, H: 6.1, I: 7.0,
    J: 0.15, K: 0.77, L: 4.0, M: 2.4, N: 6.7, O: 7.5, P: 1.9, Q: 0.095, R: 6.0,
    S: 6.3, T: 9.1, U: 2.8, V: 0.98, W: 2.4, X: 0.15, Y: 2.0, Z: 0.074
};

const COMMON_WORDS_SET = new Set([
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
]);

const SAMPLE_PRESETS = {
    caesar_quote: "Veni, vidi, vici. (I came, I saw, I conquered) - Julius Caesar",
    pangram: "The quick brown fox jumps over the lazy dog.",
    classified: "TOP SECRET: Operation Nightfall initiates at 0400 hours. Encryption key alpha-9.",
    rome_history: "Experience is the teacher of all things. - Julius Caesar (44 BC)",
    puzzle_mystery: "Nzyrclefwletzy! Jzf nclyxpo esp bfdmpcp ntdspc!"
};

const ALGORITHM_HINTS = {
    caesar: "Shifts every letter forward or backward by a fixed number (1–25). Great for classic secret codes.",
    rot13: "Always shifts by 13 letters. Applying ROT13 twice brings back the exact original message!",
    atbash: "Mirrors the alphabet (A ↔ Z, B ↔ Y). Encrypting and decrypting work identically.",
    vigenere: "Uses a repeating keyword so the same letter can encrypt differently each time."
};

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ALLOWED_CIPHERS = new Set(['caesar', 'rot13', 'atbash', 'vigenere']);
const ALLOWED_MODES = new Set(['encrypt', 'decrypt']);
const MAX_TEXT_LENGTH = 100000;
const MAX_KEY_LENGTH = 64;
const MAX_UPLOAD_BYTES = 1024 * 1024;

const state = {
    cipherType: 'caesar',
    mode: 'encrypt',
    shift: 3,
    vigenereKey: 'CIPHER',
    shiftDigits: true,
    inputText: 'Experience is the teacher of all things. - Julius Caesar (44 BC)',
    outputText: '',
    selectedLetterIdx: 0,
    showStepBreakdown: false,
    freqSource: 'output',
    freqHoverIdx: -1,
    lastCandidates: [],
    lastCrackerText: '',
    theme: 'dark'
};

let elements = {};
let wheelDragState = { active: false, startAngle: 0, startShift: 3, moved: false };
let freqBarMeta = [];
let liveCrackTimer = null;

const sanitizeCipherType = (v) => (typeof v === 'string' && ALLOWED_CIPHERS.has(v) ? v : 'caesar');
const sanitizeMode = (v) => (typeof v === 'string' && ALLOWED_MODES.has(v) ? v : 'encrypt');
const sanitizeShift = (v) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.max(1, Math.min(25, n)) : 3;
};
const sanitizeText = (v, maxLen = MAX_TEXT_LENGTH) => (typeof v === 'string' ? v.slice(0, maxLen) : '');
const escapeHtml = (t) => String(t ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const countWords = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const on = (el, ev, fn, opts) => el && el.addEventListener(ev, fn, opts);

function initElements() {
    const ids = {
        btnThemeToggle: 'btn-theme-toggle', btnHelpModal: 'btn-help-modal', helpModal: 'help-modal',
        btnCloseHelp: 'btn-close-help', quickTipBanner: 'quick-tip-banner', btnDismissTip: 'btn-dismiss-tip',
        cipherTypeSelect: 'cipher-type', algorithmHint: 'algorithm-hint', btnModeEncrypt: 'btn-mode-encrypt',
        btnModeDecrypt: 'btn-mode-decrypt', caesarControls: 'caesar-controls', vigenereControls: 'vigenere-controls',
        vigenereKeyPreview: 'vigenere-key-preview', shiftSlider: 'shift-slider', shiftValBadge: 'shift-val-badge',
        btnRandomShift: 'btn-random-shift', btnShiftMinus: 'btn-shift-minus', btnShiftPlus: 'btn-shift-plus',
        vigenereKeyInput: 'vigenere-key', toggleDigits: 'toggle-digits', digitsSwitchGroup: 'digits-switch-group',
        samplePresets: 'sample-presets', alphabetStrip: 'alphabet-strip', mappingFocusBadge: 'mapping-focus-badge',
        mappingStripSubtitle: 'mapping-strip-subtitle', inputDropzone: 'input-dropzone', dropOverlay: 'drop-overlay',
        inputText: 'input-text', outputText: 'output-text', inputCharCount: 'input-char-count',
        outputCharCount: 'output-char-count', inputModeBadge: 'input-mode-badge', outputModeBadge: 'output-mode-badge',
        shiftSummaryBar: 'shift-summary-bar', btnCrackInput: 'btn-crack-input', btnPaste: 'btn-paste',
        btnClear: 'btn-clear', btnSwap: 'btn-swap', btnCopy: 'btn-copy', btnShareLink: 'btn-share-link',
        btnToggleSteps: 'btn-toggle-steps', stepBreakdownPanel: 'step-breakdown-panel',
        stepBreakdownInfo: 'step-breakdown-info', stepBreakdownChips: 'step-breakdown-chips',
        btnDownload: 'btn-download', fileUpload: 'file-upload', btnQuickCrack: 'btn-quick-crack',
        wheelCanvas: 'cipher-wheel-canvas', wheelMappingPreview: 'wheel-mapping-preview',
        historyList: 'history-list', btnSaveSnapshot: 'btn-save-snapshot',
        btnClearHistory: 'btn-clear-history', freqChartCanvas: 'freq-chart-canvas', freqTooltip: 'freq-tooltip',
        btnAlignPeakE: 'btn-align-peak-e', crackerInput: 'cracker-input', btnCrackerPaste: 'btn-cracker-paste',
        btnCrackerClear: 'btn-cracker-clear', crackerShiftDigits: 'cracker-shift-digits',
        crackerLiveMode: 'cracker-live-mode', btnRunCracker: 'btn-run-cracker',
        btnLoadSampleEncrypted: 'btn-load-sample-encrypted', topMatchBanner: 'top-match-banner',
        topShiftVal: 'top-shift-val', topConfidenceVal: 'top-confidence-val', topChiVal: 'top-chi-val',
        topWordsVal: 'top-words-val', topDecryptedText: 'top-decrypted-text', btnApplyBest: 'btn-apply-best',
        btnCopyBest: 'btn-copy-best', candidateSearch: 'candidate-search', candidatesTbody: 'candidates-tbody',
        metricTotalLetters: 'metric-total-letters', metricTopLetter: 'metric-top-letter', metricIoc: 'metric-ioc',
        metricIocDesc: 'metric-ioc-desc', metricTop5: 'metric-top5', pgLetter: 'pg-letter', pgShift: 'pg-shift',
        pgMode: 'pg-mode', pgStep1: 'pg-step-1', pgStep2: 'pg-step-2',
        pgApplyWorkstation: 'pg-apply-workstation', toastContainer: 'toast-container'
    };
    const queries = {
        tabs: '.tab-btn', tabPanes: '.tab-pane', quickVkeyChips: '.quick-vkey-chip',
        quickChips: '.quick-chip', freqSourcePills: '.source-pill'
    };
    elements = {};
    for (const [k, id] of Object.entries(ids)) elements[k] = document.getElementById(id);
    for (const [k, sel] of Object.entries(queries)) elements[k] = document.querySelectorAll(sel);
}

function getThemeColors() {
    const isLight = state.theme === 'light';
    return {
        outerFill: isLight ? 'rgba(241, 245, 249, 0.95)' : 'rgba(15, 23, 42, 0.85)',
        innerFill: isLight ? 'rgba(226, 232, 240, 0.95)' : 'rgba(8, 13, 26, 0.95)',
        hubFill: isLight ? 'rgba(255, 255, 255, 0.98)' : 'rgba(30, 41, 59, 0.9)',
        hubText: isLight ? '#0f172a' : '#f8fafc',
        outerText: isLight ? '#0369a1' : '#38bdf8',
        innerText: isLight ? '#047857' : '#34d399',
        gridStroke: isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.08)',
        axisText: isLight ? '#475569' : '#64748b',
        labelText: isLight ? '#334155' : '#94a3b8',
        barCyan: isLight ? '#0284c7' : '#06b6d4',
        barCyanHover: isLight ? '#0ea5e9' : '#22d3ee',
        barLabel: isLight ? '#0369a1' : '#38bdf8',
        refBar: isLight ? 'rgba(124, 58, 237, 0.25)' : 'rgba(139, 92, 246, 0.22)'
    };
}

function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('caesar_theme', state.theme);
    if (elements.btnThemeToggle) {
        elements.btnThemeToggle.innerHTML = `<i class="fa-solid ${state.theme === 'light' ? 'fa-moon' : 'fa-sun'}"></i>`;
    }
    drawCipherWheel();
    renderFrequencyChart();
}

function setMode(mode) {
    state.mode = sanitizeMode(mode);
    elements.btnModeEncrypt?.classList.toggle('active', state.mode === 'encrypt');
    elements.btnModeDecrypt?.classList.toggle('active', state.mode === 'decrypt');
}

function selectLetter(idx) {
    state.selectedLetterIdx = idx;
    updateShiftSummary();
    highlightAlphabetCell(idx);
    drawCipherWheel();
}

function transformCaesar(text, shift, isDecrypt, shiftDigits) {
    let s = parseInt(shift, 10) || 0;
    if (isDecrypt) s = -s;
    return text.split('').map(char => {
        const c = char.charCodeAt(0);
        if (c >= 65 && c <= 90) return String.fromCharCode(((c - 65 + s) % 26 + 26) % 26 + 65);
        if (c >= 97 && c <= 122) return String.fromCharCode(((c - 97 + s) % 26 + 26) % 26 + 97);
        if (shiftDigits && c >= 48 && c <= 57) return String.fromCharCode(((c - 48 + s) % 10 + 10) % 10 + 48);
        return char;
    }).join('');
}

function transformAtbash(text) {
    return text.split('').map(char => {
        const c = char.charCodeAt(0);
        if (c >= 65 && c <= 90) return String.fromCharCode(90 - (c - 65));
        if (c >= 97 && c <= 122) return String.fromCharCode(122 - (c - 97));
        return char;
    }).join('');
}

function transformVigenere(text, key, isDecrypt) {
    const cleanKey = (key || 'KEY').toUpperCase().replace(/[^A-Z]/g, '');
    if (!cleanKey) return text;
    let keyIdx = 0;
    return text.split('').map(char => {
        const c = char.charCodeAt(0);
        const upper = c >= 65 && c <= 90, lower = c >= 97 && c <= 122;
        if (!upper && !lower) return char;
        const kShift = cleanKey.charCodeAt(keyIdx++ % cleanKey.length) - 65;
        const start = upper ? 65 : 97;
        return String.fromCharCode(((c - start + (isDecrypt ? -kShift : kShift)) % 26 + 26) % 26 + start);
    }).join('');
}

function getEffectiveMappingForIndex(idx) {
    const dec = state.mode === 'decrypt';
    if (state.cipherType === 'caesar') return ((idx + (dec ? -state.shift : state.shift)) % 26 + 26) % 26;
    if (state.cipherType === 'rot13') return (idx + 13) % 26;
    if (state.cipherType === 'atbash') return 25 - idx;
    const cleanKey = (state.vigenereKey || 'A').toUpperCase().replace(/[^A-Z]/g, '') || 'A';
    const kShift = cleanKey.charCodeAt(0) - 65;
    return ((idx + (dec ? -kShift : kShift)) % 26 + 26) % 26;
}

function executeTransform() {
    if (!elements.inputText) return;
    const text = elements.inputText.value;
    state.inputText = text;
    const isDecrypt = state.mode === 'decrypt';
    const ops = {
        caesar: () => transformCaesar(text, state.shift, isDecrypt, state.shiftDigits),
        rot13: () => transformCaesar(text, 13, false, false),
        atbash: () => transformAtbash(text),
        vigenere: () => transformVigenere(text, state.vigenereKey, isDecrypt)
    };
    const result = (ops[state.cipherType] || (() => text))();

    state.outputText = result;
    if (elements.outputText) elements.outputText.value = result;
    if (elements.inputCharCount) elements.inputCharCount.textContent = `${text.length} chars • ${countWords(text)} words`;
    if (elements.outputCharCount) elements.outputCharCount.textContent = `${result.length} chars • ${countWords(result)} words`;
    if (elements.inputModeBadge) {
        elements.inputModeBadge.innerHTML = isDecrypt ? '<i class="fa-solid fa-user-secret"></i> Ciphertext Input' : '<i class="fa-solid fa-pen-nib"></i> Plaintext Input';
    }
    if (elements.outputModeBadge) {
        elements.outputModeBadge.innerHTML = isDecrypt ? '<i class="fa-solid fa-lock-open"></i> Decrypted Result' : '<i class="fa-solid fa-shield-cat"></i> Encrypted Result';
    }

    syncControlStates();
    updateShiftSummary();
    renderAlphabetStrip();
    drawCipherWheel();
    if (state.showStepBreakdown) renderStepBreakdown();
    renderFrequencyChart();
}

function syncControlStates() {
    elements.caesarControls?.classList.toggle('hidden', state.cipherType !== 'caesar');
    elements.vigenereControls?.classList.toggle('hidden', state.cipherType !== 'vigenere');
    if (elements.algorithmHint) elements.algorithmHint.textContent = ALGORITHM_HINTS[state.cipherType] || '';
    if (elements.shiftSlider) elements.shiftSlider.value = state.shift;
    if (elements.shiftValBadge) elements.shiftValBadge.textContent = state.shift;
    elements.quickChips.forEach(chip => chip.classList.toggle('active', parseInt(chip.getAttribute('data-shift'), 10) === state.shift));

    const digitsSupported = state.cipherType === 'caesar';
    if (elements.toggleDigits) elements.toggleDigits.disabled = !digitsSupported;
    if (elements.digitsSwitchGroup) elements.digitsSwitchGroup.style.opacity = digitsSupported ? '1' : '0.55';

    if (elements.vigenereKeyPreview) {
        const cleanKey = (state.vigenereKey || '').toUpperCase().replace(/[^A-Z]/g, '');
        elements.vigenereKeyPreview.textContent = cleanKey
            ? `Key shifts: ${cleanKey.slice(0, 10).split('').map(ch => `${ch}(+${ch.charCodeAt(0) - 65})`).join(' ')}${cleanKey.length > 10 ? ' …' : ''}`
            : 'Enter letters A–Z to set keyword shifts';
    }
    if (elements.btnQuickCrack) {
        elements.btnQuickCrack.innerHTML = state.mode === 'decrypt'
            ? '<i class="fa-solid fa-wand-magic-sparkles"></i> Crack Input with Smart Analyzer'
            : '<i class="fa-solid fa-wand-magic-sparkles"></i> Test Output in Smart Cracker';
    }
}

function updateShiftSummary() {
    if (!elements.shiftSummaryBar) return;
    const algName = { caesar: 'Caesar Cipher', rot13: 'ROT13', atbash: 'Atbash Cipher', vigenere: 'Vigenère' }[state.cipherType] || 'Cipher';
    const digitsStr = (state.cipherType === 'caesar' && state.shiftDigits) ? 'Yes' : 'No';
    const shiftStr = state.cipherType === 'caesar'
        ? `${state.mode === 'decrypt' ? '-' : '+'}${state.shift}`
        : (state.cipherType === 'rot13' ? '+13' : (state.cipherType === 'vigenere' ? `Key: ${(state.vigenereKey || 'KEY').toUpperCase()}` : 'Mirror'));

    elements.shiftSummaryBar.innerHTML = `<span><i class="fa-solid fa-info-circle"></i> Algorithm: <strong>${escapeHtml(algName)}</strong> | Key: <strong>${escapeHtml(shiftStr)}</strong> | Shift Digits: <strong>${escapeHtml(digitsStr)}</strong> | Mode: <strong>${escapeHtml(sanitizeMode(state.mode).toUpperCase())}</strong></span>`;

    const inChar = ALPHABET[state.selectedLetterIdx];
    const outChar = ALPHABET[getEffectiveMappingForIndex(state.selectedLetterIdx)];
    const mappingText = state.cipherType === 'atbash' ? `${inChar} ↔ ${outChar}` : `${inChar} → ${outChar}`;

    if (elements.wheelMappingPreview) elements.wheelMappingPreview.textContent = state.cipherType === 'vigenere' ? `${mappingText} (1st key)` : mappingText;
    if (elements.mappingFocusBadge) elements.mappingFocusBadge.textContent = state.cipherType === 'vigenere' ? `${mappingText} (Key[0])` : mappingText;
    if (elements.mappingStripSubtitle) {
        elements.mappingStripSubtitle.textContent = state.cipherType === 'vigenere'
            ? '(Showing 1st keyword letter shift; hover/click to inspect)'
            : '(Hover or click any letter to trace on wheel)';
    }
}

function renderAlphabetStrip() {
    if (!elements.alphabetStrip) return;
    elements.alphabetStrip.innerHTML = '';
    for (let i = 0; i < 26; i++) {
        const outIdx = getEffectiveMappingForIndex(i);
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `alpha-cell ${i === state.selectedLetterIdx ? 'active' : ''}`;
        cell.setAttribute('aria-label', `${ALPHABET[i]} maps to ${ALPHABET[outIdx]}`);
        cell.innerHTML = `<span class="alpha-in">${ALPHABET[i]}</span><span class="alpha-arrow">&darr;</span><span class="alpha-out">${ALPHABET[outIdx]}</span>`;
        on(cell, 'mouseenter', () => selectLetter(i));
        on(cell, 'click', () => selectLetter(i));
        elements.alphabetStrip.appendChild(cell);
    }
}

function highlightAlphabetCell(idx) {
    elements.alphabetStrip?.querySelectorAll('.alpha-cell').forEach((cell, i) => cell.classList.toggle('active', i === idx));
}

function renderStepBreakdown() {
    if (!elements.stepBreakdownPanel || !elements.stepBreakdownChips) return;
    const text = state.inputText || '', maxChars = 72, slice = text.slice(0, maxChars);
    const isDecrypt = state.mode === 'decrypt';
    const cleanKey = (state.vigenereKey || 'KEY').toUpperCase().replace(/[^A-Z]/g, '') || 'A';

    if (elements.stepBreakdownInfo) {
        elements.stepBreakdownInfo.textContent = text.length > maxChars ? `Showing first ${maxChars} of ${text.length} characters` : `${text.length} characters analyzed`;
    }
    elements.stepBreakdownChips.innerHTML = '';
    if (!slice) {
        elements.stepBreakdownChips.innerHTML = '<span class="history-empty">Type a message to see how each character transforms.</span>';
        return;
    }

    let vigIdx = 0;
    for (let i = 0; i < slice.length; i++) {
        const ch = slice[i], outCh = (state.outputText || '')[i] || ch, code = ch.charCodeAt(0);
        const isAlpha = (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
        const isDigit = code >= 48 && code <= 57;
        const chip = document.createElement('span');

        if (isAlpha) {
            let op = `${isDecrypt ? '-' : '+'}${state.shift}`;
            if (state.cipherType === 'rot13') op = '+13';
            else if (state.cipherType === 'atbash') op = 'mirror';
            else if (state.cipherType === 'vigenere') {
                const kChar = cleanKey[vigIdx++ % cleanKey.length];
                op = `${kChar}(${isDecrypt ? '-' : '+'}${kChar.charCodeAt(0) - 65})`;
            }
            chip.className = 'step-chip';
            chip.innerHTML = `<span class="sc-in">${escapeHtml(ch)}</span><span class="sc-op">${op}&rarr;</span><span class="sc-out">${escapeHtml(outCh)}</span>`;
            const letterIdx = ch.toUpperCase().charCodeAt(0) - 65;
            on(chip, 'mouseenter', () => selectLetter(letterIdx));
            on(chip, 'click', () => selectLetter(letterIdx));
        } else if (isDigit && state.cipherType === 'caesar' && state.shiftDigits) {
            chip.className = 'step-chip';
            chip.innerHTML = `<span class="sc-in">${escapeHtml(ch)}</span><span class="sc-op">${isDecrypt ? '-' : '+'}${state.shift}&rarr;</span><span class="sc-out">${escapeHtml(outCh)}</span>`;
        } else {
            chip.className = 'step-chip step-chip-unchanged';
            chip.innerHTML = `<span class="sc-in">${ch === ' ' ? '␣' : (ch === '\n' ? '↵' : escapeHtml(ch))}</span>`;
        }
        elements.stepBreakdownChips.appendChild(chip);
    }
}

function drawCipherWheel() {
    const canvas = elements.wheelCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), cx = canvas.width / 2, cy = canvas.height / 2, colors = getThemeColors();
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const outerR = 118, innerR = 80, hubR = 40, step = (2 * Math.PI) / 26;
    const drawRing = (r1, r2, fill, stroke) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r1, 0, 2 * Math.PI);
        ctx.arc(cx, cy, r2, 0, 2 * Math.PI, true);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    };
    drawRing(outerR, innerR, colors.outerFill, 'rgba(6, 182, 212, 0.45)');
    drawRing(innerR, hubR, colors.innerFill, 'rgba(16, 185, 129, 0.45)');

    const selAngle = state.selectedLetterIdx * step - Math.PI / 2;
    const outerSelR = outerR - 19, innerSelR = innerR - 19;
    const ox = cx + outerSelR * Math.cos(selAngle), oy = cy + outerSelR * Math.sin(selAngle);
    const ix = cx + innerSelR * Math.cos(selAngle), iy = cy + innerSelR * Math.sin(selAngle);

    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ix, iy);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    for (const [x, y, r, fill, stroke] of [
        [ox, oy, 11, 'rgba(6, 182, 212, 0.28)', '#06b6d4'],
        [ix, iy, 10, 'rgba(16, 185, 129, 0.28)', '#10b981']
    ]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, hubR - 2, 0, 2 * Math.PI);
    ctx.fillStyle = colors.hubFill;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = colors.hubText;
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shiftDisplay = state.cipherType === 'rot13' ? '+13'
        : state.cipherType === 'atbash' ? 'A↔Z'
        : state.cipherType === 'vigenere' ? 'KEY'
        : `${state.mode === 'decrypt' ? '-' : '+'}${state.shift}`;
    ctx.fillText(shiftDisplay, cx, cy - 5);
    ctx.font = '600 9px sans-serif';
    ctx.fillStyle = colors.axisText;
    ctx.fillText(state.mode === 'decrypt' ? 'DECRYPT' : 'ENCRYPT', cx, cy + 12);

    for (let i = 0; i < 26; i++) {
        const a = i * step - Math.PI / 2, sel = i === state.selectedLetterIdx;
        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = sel ? '#f59e0b' : colors.outerText;
        ctx.fillText(ALPHABET[i], cx + outerSelR * Math.cos(a), cy + outerSelR * Math.sin(a));
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = sel ? '#f59e0b' : colors.innerText;
        ctx.fillText(ALPHABET[getEffectiveMappingForIndex(i)], cx + innerSelR * Math.cos(a), cy + innerSelR * Math.sin(a));
    }

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR - 3);
    ctx.lineTo(cx - 6, cy - outerR - 11);
    ctx.lineTo(cx + 6, cy - outerR - 11);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
}

function getCanvasPointerPos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    const pt = evt.touches ? evt.touches[0] : evt;
    return { x: (pt.clientX - rect.left) * (canvas.width / rect.width), y: (pt.clientY - rect.top) * (canvas.height / rect.height) };
}

function setupInteractiveWheel() {
    const canvas = elements.wheelCanvas;
    if (!canvas) return;

    const handleStart = (evt) => {
        const pos = getCanvasPointerPos(canvas, evt), cx = canvas.width / 2, cy = canvas.height / 2;
        const dist = Math.hypot(pos.x - cx, pos.y - cy);
        if (dist < 40 || dist > 125) return;
        evt.preventDefault();
        wheelDragState = { active: true, startAngle: Math.atan2(pos.y - cy, pos.x - cx), startShift: state.shift, moved: false };
        canvas.classList.add('dragging');
    };

    const handleMove = (evt) => {
        if (!wheelDragState.active) return;
        evt.preventDefault();
        const pos = getCanvasPointerPos(canvas, evt);
        let delta = Math.atan2(pos.y - canvas.height / 2, pos.x - canvas.width / 2) - wheelDragState.startAngle;
        if (delta > Math.PI) delta -= 2 * Math.PI;
        if (delta < -Math.PI) delta += 2 * Math.PI;
        const steps = Math.round(delta / ((2 * Math.PI) / 26));
        if (steps !== 0) {
            wheelDragState.moved = true;
            if (state.cipherType !== 'caesar') {
                state.cipherType = 'caesar';
                if (elements.cipherTypeSelect) elements.cipherTypeSelect.value = 'caesar';
                showToast('Switched to Caesar Cipher for custom wheel rotation!', 'info');
            }
            const next = ((wheelDragState.startShift + (state.mode === 'decrypt' ? 1 : -1) * steps - 1) % 25 + 25) % 25 + 1;
            if (next !== state.shift) {
                state.shift = next;
                executeTransform();
            }
        }
    };

    const handleEnd = (evt) => {
        if (!wheelDragState.active) return;
        const wasMoved = wheelDragState.moved;
        wheelDragState.active = false;
        canvas.classList.remove('dragging');
        if (!wasMoved) {
            const pt = evt.changedTouches ? evt.changedTouches[0] : evt;
            const pos = getCanvasPointerPos(canvas, pt);
            let angle = Math.atan2(pos.y - canvas.height / 2, pos.x - canvas.width / 2) + Math.PI / 2;
            if (angle < 0) angle += 2 * Math.PI;
            selectLetter(Math.round(angle / ((2 * Math.PI) / 26)) % 26);
        }
    };

    on(canvas, 'mousedown', handleStart);
    on(window, 'mousemove', handleMove);
    on(window, 'mouseup', handleEnd);
    on(canvas, 'touchstart', handleStart, { passive: false });
    on(window, 'touchmove', handleMove, { passive: false });
    on(window, 'touchend', handleEnd);
}

function getFrequencyTextSource() {
    if (state.freqSource === 'input') return elements.inputText?.value || '';
    if (state.freqSource === 'cracker') return elements.crackerInput?.value || '';
    return state.outputText || elements.outputText?.value || '';
}

function renderFrequencyChart() {
    const canvas = elements.freqChartCanvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, colors = getThemeColors();
    ctx.clearRect(0, 0, w, h);

    const letters = getFrequencyTextSource().toUpperCase().split('').filter(c => c >= 'A' && c <= 'Z');
    const total = letters.length;
    const counts = Object.fromEntries(ALPHABET.split('').map(c => [c, 0]));
    letters.forEach(c => counts[c]++);

    if (elements.metricTotalLetters) elements.metricTotalLetters.textContent = total;
    const sortedEntries = Object.entries(counts).filter(([, cnt]) => cnt > 0).sort((a, b) => b[1] - a[1]);
    if (elements.metricTopLetter) elements.metricTopLetter.textContent = sortedEntries.length ? `${sortedEntries[0][0]} (${sortedEntries[0][1]})` : '-';
    if (elements.metricTop5) elements.metricTop5.textContent = sortedEntries.slice(0, 5).map(([ch]) => ch).join(', ') || '-';
    if (elements.metricIoc) {
        if (total > 1) {
            const sum = ALPHABET.split('').reduce((acc, c) => acc + counts[c] * (counts[c] - 1), 0);
            const ioc = sum / (total * (total - 1));
            elements.metricIoc.textContent = ioc.toFixed(3);
            if (elements.metricIocDesc) {
                elements.metricIocDesc.textContent = ioc >= 0.055
                    ? 'Index of Coincidence (English / Monoalphabetic)'
                    : 'Index of Coincidence (Flat / Polyalphabetic)';
            }
        } else {
            elements.metricIoc.textContent = '-';
        }
    }

    const padL = 45, padR = 20, padT = 30, padB = 40, chartW = w - padL - padR, chartH = h - padT - padB;
    const maxPct = 16, barSpacing = chartW / 26, barW = barSpacing * 0.58;

    ctx.strokeStyle = colors.gridStroke;
    ctx.lineWidth = 1;
    ctx.font = '10px monospace';
    ctx.fillStyle = colors.axisText;
    ctx.textAlign = 'right';
    for (let p = 0; p <= maxPct; p += 4) {
        const y = padT + chartH - (p / maxPct) * chartH;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.fillText(`${p}%`, padL - 8, y + 3);
    }

    freqBarMeta = [];
    ctx.fillStyle = colors.refBar;
    for (let i = 0; i < 26; i++) {
        const x = padL + i * barSpacing + (barSpacing - barW) / 2;
        const refH = (ENGLISH_REF_FREQUENCIES[ALPHABET[i]] / maxPct) * chartH;
        ctx.fillRect(x, padT + chartH - refH, barW, refH);
    }

    ctx.textAlign = 'center';
    for (let i = 0; i < 26; i++) {
        const ch = ALPHABET[i], count = counts[ch], actualPct = total ? (count / total) * 100 : 0;
        const x = padL + i * barSpacing + (barSpacing - barW) / 2;
        const actH = Math.min(chartH, (actualPct / maxPct) * chartH), y = padT + chartH - actH;
        const hovered = i === state.freqHoverIdx;

        if (hovered) {
            ctx.fillStyle = 'rgba(6, 182, 212, 0.12)';
            ctx.fillRect(padL + i * barSpacing, padT, barSpacing, chartH);
        }
        ctx.fillStyle = hovered ? colors.barCyanHover : colors.barCyan;
        ctx.fillRect(x + 2, y, barW - 4, actH);
        ctx.fillStyle = hovered ? '#f59e0b' : colors.labelText;
        ctx.font = 'bold 11px monospace';
        ctx.fillText(ch, x + barW / 2, padT + chartH + 18);
        if (actualPct > 0) {
            ctx.fillStyle = colors.barLabel;
            ctx.font = '9px monospace';
            ctx.fillText(`${actualPct.toFixed(1)}%`, x + barW / 2, y - 5);
        }
        freqBarMeta.push({ letter: ch, count, actualPct, expectedPct: ENGLISH_REF_FREQUENCIES[ch], xStart: padL + i * barSpacing, xEnd: padL + (i + 1) * barSpacing });
    }
}

function setupFrequencyChartInteraction() {
    const canvas = elements.freqChartCanvas;
    if (!canvas) return;
    on(canvas, 'mousemove', (evt) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = (evt.clientX - rect.left) * (canvas.width / rect.width);
        const hoveredIdx = freqBarMeta.findIndex(b => mouseX >= b.xStart && mouseX <= b.xEnd);
        if (hoveredIdx !== state.freqHoverIdx) {
            state.freqHoverIdx = hoveredIdx;
            renderFrequencyChart();
        }
        if (hoveredIdx >= 0 && elements.freqTooltip) {
            const b = freqBarMeta[hoveredIdx], diff = (b.actualPct - b.expectedPct).toFixed(1);
            elements.freqTooltip.innerHTML = `<strong>${b.letter}</strong> &bull; Count: ${b.count}<br>Message: ${b.actualPct.toFixed(1)}% | English: ${b.expectedPct}% (${diff > 0 ? '+' : ''}${diff}%)`;
            elements.freqTooltip.classList.remove('hidden');
            elements.freqTooltip.style.left = `${Math.min(rect.width - 210, Math.max(8, evt.clientX - rect.left + 12))}px`;
            elements.freqTooltip.style.top = `${Math.max(8, evt.clientY - rect.top - 52)}px`;
        } else {
            elements.freqTooltip?.classList.add('hidden');
        }
    });
    on(canvas, 'mouseleave', () => {
        state.freqHoverIdx = -1;
        elements.freqTooltip?.classList.add('hidden');
        renderFrequencyChart();
    });
}

async function runSmartCracker(silent = false) {
    const ciphertext = (elements.crackerInput?.value || '').trim();
    if (!ciphertext) {
        if (!silent) showToast('Please enter or load ciphertext to crack.', 'error');
        return;
    }
    const useShiftDigits = elements.crackerShiftDigits ? elements.crackerShiftDigits.checked : state.shiftDigits;
    state.lastCrackerText = ciphertext;
    if (elements.btnRunCracker) {
        elements.btnRunCracker.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';
        elements.btnRunCracker.disabled = true;
    }
    try {
        const res = await fetch('/api/brute-force', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: ciphertext, shift_digits: useShiftDigits })
        });
        if (!res.ok) throw new Error('API error');
        const data = await res.json();
        state.lastCandidates = data.candidates || [];
    } catch {
        state.lastCandidates = runLocalCracker(ciphertext, useShiftDigits);
    } finally {
        renderCrackerResults(state.lastCandidates);
        if (!silent) showToast('Decryption analysis completed!', 'success');
        if (elements.btnRunCracker) {
            elements.btnRunCracker.innerHTML = '<i class="fa-solid fa-bolt"></i> Crack Ciphertext Now';
            elements.btnRunCracker.disabled = false;
        }
    }
}

function runLocalCracker(text, useShiftDigits) {
    const candidates = [];
    for (let shift = 1; shift <= 25; shift++) {
        const decrypted = transformCaesar(text, shift, true, useShiftDigits);
        const letters = decrypted.toUpperCase().split('').filter(c => c >= 'A' && c <= 'Z');
        const counts = {};
        letters.forEach(c => { counts[c] = (counts[c] || 0) + 1; });
        let chi2 = 0;
        for (const [ch, expPct] of Object.entries(ENGLISH_REF_FREQUENCIES)) {
            const exp = letters.length * (expPct / 100);
            if (exp > 0) chi2 += Math.pow((counts[ch] || 0) - exp, 2) / exp;
        }
        const matchCount = decrypted.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => COMMON_WORDS_SET.has(w)).length;
        candidates.push({ shift, text: decrypted, chi2: Math.round(chi2 * 100) / 100, word_count: matchCount, adjustedScore: chi2 / (1.0 + matchCount * 2.5) });
    }
    candidates.sort((a, b) => a.adjustedScore - b.adjustedScore);
    const best = candidates[0].adjustedScore, range = Math.max(Math.max(...candidates.map(c => c.adjustedScore)) - best, 0.0001);
    candidates.forEach((c, i) => {
        c.confidence = Math.round(Math.max(5, Math.min(99, (1.0 - (c.adjustedScore - best) / range) * 99)) * 10) / 10;
        c.rank = i + 1;
    });
    return candidates;
}

const highlightCommonWordsHtml = (text) => text.split(/(\b[a-zA-Z]+\b)/).map(part => (
    /^[a-zA-Z]+$/.test(part) && COMMON_WORDS_SET.has(part.toLowerCase())
        ? `<span class="word-highlight">${escapeHtml(part)}</span>`
        : escapeHtml(part)
)).join('');

function renderCrackerResults(candidates) {
    if (!candidates?.length) return;
    const top = candidates[0];
    const topShift = sanitizeShift(top.shift);
    const topConf = Number.isFinite(Number(top.confidence)) ? Math.max(0, Math.min(100, Number(top.confidence))) : 0;
    const topChi = Number.isFinite(Number(top.chi2)) ? Number(top.chi2) : 0;
    const topText = sanitizeText(top.text);
    const topWords = Number.isFinite(Number(top.word_count)) ? Number(top.word_count) : undefined;
    elements.topMatchBanner?.classList.remove('hidden');
    if (elements.topShiftVal) elements.topShiftVal.textContent = `Shift +${topShift}`;
    if (elements.topConfidenceVal) elements.topConfidenceVal.textContent = `${topConf}%`;
    if (elements.topChiVal) elements.topChiVal.textContent = topChi;
    if (elements.topWordsVal) elements.topWordsVal.textContent = topWords !== undefined ? `${topWords} words` : 'Matched';
    if (elements.topDecryptedText) elements.topDecryptedText.innerHTML = highlightCommonWordsHtml(topText);
    if (elements.btnApplyBest) elements.btnApplyBest.onclick = () => openCrackedInWorkstation(topShift, state.lastCrackerText || topText);
    if (elements.btnCopyBest) elements.btnCopyBest.onclick = () => copyToClipboard(topText, 'Top decrypted plaintext copied!');
    renderCandidateRows(candidates);
}

function renderCandidateRows(candidates) {
    if (!elements.candidatesTbody) return;
    const q = (elements.candidateSearch?.value || '').trim().toLowerCase();
    const filtered = q ? candidates.filter(c => c.text.toLowerCase().includes(q) || `+${c.shift}`.includes(q) || String(c.shift) === q) : candidates;
    elements.candidatesTbody.innerHTML = '';
    if (!filtered.length) {
        elements.candidatesTbody.innerHTML = '<tr><td colspan="6" class="text-center empty-state">No candidate shifts match your filter.</td></tr>';
        return;
    }

    filtered.forEach((cand) => {
        const tr = document.createElement('tr');
        const rank = Number.isFinite(Number(cand.rank)) ? Number(cand.rank) : 0;
        const shift = sanitizeShift(cand.shift);
        const confidence = Number.isFinite(Number(cand.confidence)) ? Math.max(0, Math.min(100, Number(cand.confidence))) : 0;
        const chi2 = Number.isFinite(Number(cand.chi2)) ? Number(cand.chi2) : 0;
        const candText = sanitizeText(cand.text);
        tr.className = `candidate-row ${rank === 1 ? 'top-rank' : ''}`;
        tr.innerHTML = `
            <td><span class="rank-badge ${rank === 1 ? 'gold' : ''}">#${rank}</span></td>
            <td><strong>+${shift}</strong>${shift === 13 ? '<span class="shift-tag-rot13">ROT13</span>' : ''}</td>
            <td><div class="confidence-bar-wrapper"><div class="confidence-bar-bg"><div class="confidence-bar-fill ${confidence >= 70 ? 'high' : ''}" style="width: ${confidence}%"></div></div><span style="font-size:12px; font-weight:700;">${confidence}%</span></div></td>
            <td class="candidate-text-cell" title="Click row to expand/collapse">${escapeHtml(candText)}</td>
            <td><code>${chi2}</code></td>
            <td><div style="display:flex; gap:6px;"><button type="button" class="action-btn cand-apply-btn"><i class="fa-solid fa-arrow-right"></i> Use</button><button type="button" class="action-btn cand-copy-btn" title="Copy decrypted text"><i class="fa-solid fa-copy"></i></button></div></td>
        `;
        on(tr.querySelector('.cand-apply-btn'), 'click', () => openCrackedInWorkstation(shift, state.lastCrackerText));
        on(tr.querySelector('.cand-copy-btn'), 'click', () => copyToClipboard(candText, 'Candidate text copied!'));
        on(tr, 'click', (e) => { if (!e.target.closest('button')) tr.querySelector('.candidate-text-cell')?.classList.toggle('expanded'); });
        elements.candidatesTbody.appendChild(tr);
    });
}

function openCrackedInWorkstation(shift, ciphertext) {
    state.cipherType = 'caesar';
    state.shift = shift;
    setMode('decrypt');
    if (elements.cipherTypeSelect) elements.cipherTypeSelect.value = 'caesar';
    if (elements.crackerShiftDigits && elements.toggleDigits) {
        state.shiftDigits = elements.crackerShiftDigits.checked;
        elements.toggleDigits.checked = state.shiftDigits;
    }
    if (ciphertext && elements.inputText) elements.inputText.value = ciphertext;
    switchTab('workstation');
    executeTransform();
    saveHistorySnapshot();
    showToast(`Opened Shift +${shift} in Workstation (Decrypt mode)!`, 'success');
}

function saveHistorySnapshot() {
    const input = (elements.inputText?.value || '').trim();
    if (!input) return;
    let history = [];
    try { history = JSON.parse(localStorage.getItem('caesar_history') || '[]'); } catch { history = []; }
    if (!Array.isArray(history)) history = [];
    const entry = { cipherType: state.cipherType, mode: state.mode, shift: state.shift, vigenereKey: state.vigenereKey, shiftDigits: state.shiftDigits, inputText: input, outputText: state.outputText };
    history = [entry, ...history.filter(h => !(h.inputText === entry.inputText && h.cipherType === entry.cipherType && h.shift === entry.shift && h.mode === entry.mode))].slice(0, 6);
    localStorage.setItem('caesar_history', JSON.stringify(history));
    renderHistoryList();
}

function syncInputsFromState() {
    if (elements.cipherTypeSelect) elements.cipherTypeSelect.value = state.cipherType;
    if (elements.vigenereKeyInput) elements.vigenereKeyInput.value = state.vigenereKey;
    if (elements.toggleDigits) elements.toggleDigits.checked = state.shiftDigits;
}

function renderHistoryList() {
    if (!elements.historyList) return;
    let history = [];
    try {
        const parsed = JSON.parse(localStorage.getItem('caesar_history') || '[]');
        history = Array.isArray(parsed) ? parsed.filter(item => item && typeof item === 'object') : [];
    } catch { history = []; }

    elements.historyList.innerHTML = '';
    if (!history.length) {
        elements.historyList.innerHTML = '<span class="history-empty">No saved snapshots yet. Click "Save Snapshot" or copy/swap to keep a quick restore point.</span>';
        return;
    }

    history.slice(0, 6).forEach((item) => {
        const cipherType = sanitizeCipherType(item.cipherType), mode = sanitizeMode(item.mode), shift = sanitizeShift(item.shift);
        const vigenereKey = sanitizeText(item.vigenereKey, MAX_KEY_LENGTH) || 'CIPHER';
        const shiftDigits = item.shiftDigits !== false, inputText = sanitizeText(item.inputText);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'history-item';
        btn.innerHTML = `<span class="history-badge">${escapeHtml(cipherType === 'caesar' ? `+${shift}` : cipherType.toUpperCase())} • ${mode === 'decrypt' ? 'DEC' : 'ENC'}</span><span class="history-snippet">${escapeHtml(inputText)}</span>`;
        on(btn, 'click', () => {
            state.cipherType = cipherType;
            state.shift = shift;
            state.vigenereKey = vigenereKey;
            state.shiftDigits = shiftDigits;
            setMode(mode);
            syncInputsFromState();
            if (elements.inputText) elements.inputText.value = inputText;
            executeTransform();
            showToast('Snapshot restored!', 'success');
        });
        elements.historyList.appendChild(btn);
    });
}

function buildShareUrl() {
    const payload = {
        t: state.cipherType,
        m: state.mode === 'encrypt' ? 'decrypt' : 'encrypt',
        s: state.shift,
        k: sanitizeText(state.vigenereKey, MAX_KEY_LENGTH),
        d: state.shiftDigits ? 1 : 0,
        x: sanitizeText(state.mode === 'encrypt' ? state.outputText : state.inputText)
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return `${window.location.origin}${window.location.pathname}#c=${btoa(bin)}`;
}

function loadFromShareHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#c=') || hash.length > 150000) return;
    try {
        const bytes = Uint8Array.from(atob(hash.slice(3)), c => c.charCodeAt(0));
        const payload = JSON.parse(new TextDecoder().decode(bytes));
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
        if (payload.t !== undefined) state.cipherType = sanitizeCipherType(payload.t);
        if (payload.m !== undefined) setMode(payload.m);
        if (payload.s !== undefined) state.shift = sanitizeShift(payload.s);
        if (payload.k !== undefined) state.vigenereKey = sanitizeText(payload.k, MAX_KEY_LENGTH) || 'CIPHER';
        state.shiftDigits = payload.d !== 0;
        syncInputsFromState();
        if (typeof payload.x === 'string' && elements.inputText) elements.inputText.value = sanitizeText(payload.x);
        showToast('Loaded shared cipher message!', 'success');
    } catch { return; }
}

function initMathPlayground() {
    if (!elements.pgLetter) return;
    elements.pgLetter.innerHTML = '';
    for (let i = 0; i < 26; i++) {
        const opt = document.createElement('option');
        opt.value = i;
        opt.textContent = `${ALPHABET[i]} (${i})`;
        if (i === 4) opt.selected = true;
        elements.pgLetter.appendChild(opt);
    }
    const updatePlayground = () => {
        const x = parseInt(elements.pgLetter.value, 10) || 0;
        const n = sanitizeShift(elements.pgShift.value);
        const dec = elements.pgMode.value === 'decrypt';
        const res = dec ? ((x - n) % 26 + 26) % 26 : (x + n) % 26;
        if (elements.pgStep1) elements.pgStep1.textContent = `'${ALPHABET[x]}' = ${x}, Shift = ${dec ? '-' : '+'}${n}`;
        if (elements.pgStep2) elements.pgStep2.innerHTML = `(${x} ${dec ? '-' : '+'} ${n}) mod 26 = ${res} &rarr; <strong>${ALPHABET[res]}</strong>`;
        if (elements.pgApplyWorkstation) elements.pgApplyWorkstation.innerHTML = `<i class="fa-solid fa-play"></i> Apply Shift +${n} in Workstation`;
    };
    on(elements.pgLetter, 'change', updatePlayground);
    on(elements.pgShift, 'input', updatePlayground);
    on(elements.pgMode, 'change', updatePlayground);
    on(elements.pgApplyWorkstation, 'click', () => {
        const n = sanitizeShift(elements.pgShift.value);
        state.cipherType = 'caesar';
        state.shift = n;
        setMode(elements.pgMode.value);
        if (elements.cipherTypeSelect) elements.cipherTypeSelect.value = 'caesar';
        switchTab('workstation');
        executeTransform();
        showToast(`Applied Shift +${n} (${state.mode}) in Workstation!`, 'success');
    });
    updatePlayground();
}

function switchTab(targetTab) {
    elements.tabs?.forEach(btn => {
        const active = btn.getAttribute('data-tab') === targetTab;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    elements.tabPanes?.forEach(pane => pane.classList.toggle('active', pane.id === `tab-${targetTab}`));
    if (targetTab === 'frequency') renderFrequencyChart();
    if (targetTab === 'workstation') drawCipherWheel();
}

function copyToClipboard(text, msg = 'Copied to clipboard!') {
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast(msg, 'success'));
    } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(msg, 'success');
    }
}

function showToast(message, type = 'info') {
    if (!elements.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'success' ? 'toast-success' : ''}`;
    const icon = type === 'success' ? 'fa-circle-check' : (type === 'error' ? 'fa-triangle-exclamation' : 'fa-info-circle');
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;
    elements.toastContainer.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(100%)';
        setTimeout(() => toast.remove(), 250);
    }, 3000);
}

function sendToCracker(text) {
    if (elements.crackerInput) elements.crackerInput.value = text;
    switchTab('cracker');
    runSmartCracker();
}

function loadTextFile(file, prefix = 'Loaded file') {
    if (!file) return;
    const isTextExt = /\.(txt|text)$/i.test(file.name || ''), isTextMime = !file.type || file.type.startsWith('text/');
    if (!isTextExt && !isTextMime) return showToast('Only plain text (.txt) files are supported.', 'error');
    if (file.size > MAX_UPLOAD_BYTES) return showToast('File exceeds 1 MB maximum size limit.', 'error');
    const reader = new FileReader();
    reader.onload = (ev) => {
        if (elements.inputText) elements.inputText.value = sanitizeText(ev.target.result);
        executeTransform();
        showToast(`${prefix}: ${file.name}`, 'success');
    };
    reader.readAsText(file);
}

async function pasteTo(el, onSuccess) {
    try {
        const text = await navigator.clipboard.readText();
        if (text && el) {
            el.value = text;
            onSuccess();
        }
    } catch {
        showToast('Unable to read clipboard. Please paste manually.', 'error');
    }
}

function initializeEvents() {
    initElements();
    applyTheme(localStorage.getItem('caesar_theme') || 'dark');
    on(elements.btnThemeToggle, 'click', () => applyTheme(state.theme === 'dark' ? 'light' : 'dark'));

    if (localStorage.getItem('caesar_tip_dismissed') === '1') elements.quickTipBanner?.classList.add('hidden');
    on(elements.btnDismissTip, 'click', () => {
        elements.quickTipBanner?.classList.add('hidden');
        localStorage.setItem('caesar_tip_dismissed', '1');
    });

    on(elements.btnHelpModal, 'click', () => elements.helpModal?.classList.remove('hidden'));
    on(elements.btnCloseHelp, 'click', () => elements.helpModal?.classList.add('hidden'));
    on(elements.helpModal, 'click', (e) => { if (e.target === elements.helpModal) elements.helpModal.classList.add('hidden'); });

    elements.tabs.forEach(btn => on(btn, 'click', () => switchTab(btn.getAttribute('data-tab'))));
    on(elements.inputText, 'input', executeTransform);
    on(elements.cipherTypeSelect, 'change', (e) => { state.cipherType = sanitizeCipherType(e.target.value); executeTransform(); });
    on(elements.btnModeEncrypt, 'click', () => { setMode('encrypt'); executeTransform(); });
    on(elements.btnModeDecrypt, 'click', () => { setMode('decrypt'); executeTransform(); });
    on(elements.shiftSlider, 'input', (e) => { state.shift = sanitizeShift(e.target.value); executeTransform(); });
    on(elements.btnShiftMinus, 'click', () => { if (state.shift > 1) { state.shift--; executeTransform(); } });
    on(elements.btnShiftPlus, 'click', () => { if (state.shift < 25) { state.shift++; executeTransform(); } });
    on(elements.btnRandomShift, 'click', () => {
        let next = Math.floor(Math.random() * 25) + 1;
        if (next === state.shift) next = (next % 25) + 1;
        state.shift = next;
        executeTransform();
        showToast(`Random shift set to +${next}`, 'info');
    });

    elements.quickChips.forEach(chip => on(chip, 'click', () => { state.shift = parseInt(chip.getAttribute('data-shift'), 10); executeTransform(); }));
    on(elements.vigenereKeyInput, 'input', (e) => { state.vigenereKey = sanitizeText(e.target.value, MAX_KEY_LENGTH) || 'A'; executeTransform(); });
    elements.quickVkeyChips.forEach(chip => on(chip, 'click', () => {
        state.vigenereKey = chip.getAttribute('data-vkey');
        if (elements.vigenereKeyInput) elements.vigenereKeyInput.value = state.vigenereKey;
        executeTransform();
    }));
    on(elements.toggleDigits, 'change', (e) => { state.shiftDigits = e.target.checked; executeTransform(); });

    on(elements.samplePresets, 'change', (e) => {
        const val = e.target.value;
        if (!SAMPLE_PRESETS[val]) return;
        if (elements.inputText) elements.inputText.value = SAMPLE_PRESETS[val];
        if (val === 'puzzle_mystery') {
            state.cipherType = 'caesar';
            state.shift = 11;
            setMode('decrypt');
            if (elements.cipherTypeSelect) elements.cipherTypeSelect.value = 'caesar';
            showToast('Mystery puzzle loaded & decoded with Shift 11!', 'success');
        } else {
            showToast('Sample preset loaded!', 'info');
        }
        executeTransform();
    });

    on(elements.btnSwap, 'click', () => {
        saveHistorySnapshot();
        if (elements.inputText) elements.inputText.value = elements.outputText?.value || '';
        setMode(state.mode === 'encrypt' ? 'decrypt' : 'encrypt');
        executeTransform();
        showToast('Swapped text & inverted mode!', 'info');
    });
    on(elements.btnCrackInput, 'click', () => sendToCracker(elements.inputText?.value || ''));
    on(elements.btnQuickCrack, 'click', () => sendToCracker((state.mode === 'decrypt' ? elements.inputText?.value : elements.outputText?.value) || ''));
    on(elements.btnToggleSteps, 'click', () => {
        state.showStepBreakdown = !state.showStepBreakdown;
        elements.stepBreakdownPanel?.classList.toggle('hidden', !state.showStepBreakdown);
        elements.btnToggleSteps?.classList.toggle('btn-accent', state.showStepBreakdown);
        if (state.showStepBreakdown) renderStepBreakdown();
    });
    on(elements.btnShareLink, 'click', () => copyToClipboard(buildShareUrl(), 'Shareable link copied to clipboard!'));
    on(elements.btnCopy, 'click', () => {
        if (elements.outputText) {
            saveHistorySnapshot();
            copyToClipboard(elements.outputText.value, 'Result copied to clipboard!');
        }
    });
    on(elements.btnPaste, 'click', () => pasteTo(elements.inputText, () => { executeTransform(); showToast('Pasted from clipboard!', 'info'); }));
    on(elements.btnClear, 'click', () => { if (elements.inputText) elements.inputText.value = ''; executeTransform(); showToast('Input cleared.', 'info'); });
    on(elements.btnDownload, 'click', () => {
        const url = URL.createObjectURL(new Blob([elements.outputText?.value || ''], { type: 'text/plain;charset=utf-8' }));
        const a = Object.assign(document.createElement('a'), { href: url, download: `cipher_${state.cipherType}_result.txt` });
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('File exported!', 'success');
    });

    on(elements.fileUpload, 'change', (e) => { loadTextFile(e.target.files[0], 'Loaded file'); e.target.value = ''; });
    if (elements.inputDropzone) {
        ['dragenter', 'dragover'].forEach(ev => on(elements.inputDropzone, ev, (e) => {
            e.preventDefault();
            elements.inputDropzone.classList.add('drag-over');
            elements.dropOverlay?.classList.remove('hidden');
        }));
        ['dragleave', 'drop'].forEach(ev => on(elements.inputDropzone, ev, (e) => {
            e.preventDefault();
            elements.inputDropzone.classList.remove('drag-over');
            elements.dropOverlay?.classList.add('hidden');
        }));
        on(elements.inputDropzone, 'drop', (e) => loadTextFile(e.dataTransfer?.files?.[0], 'Loaded dropped file'));
    }

    on(elements.btnSaveSnapshot, 'click', () => { saveHistorySnapshot(); showToast('Saved snapshot to Recent Activity!', 'success'); });
    on(elements.btnClearHistory, 'click', () => { localStorage.removeItem('caesar_history'); renderHistoryList(); showToast('History cleared.', 'info'); });
    on(elements.btnRunCracker, 'click', () => runSmartCracker(false));
    on(elements.btnCrackerPaste, 'click', () => pasteTo(elements.crackerInput, () => {
        if (elements.crackerLiveMode?.checked) runSmartCracker(true);
        showToast('Pasted into Smart Cracker!', 'info');
    }));
    on(elements.btnCrackerClear, 'click', () => {
        if (elements.crackerInput) elements.crackerInput.value = '';
        elements.topMatchBanner?.classList.add('hidden');
        if (elements.candidatesTbody) elements.candidatesTbody.innerHTML = '<tr><td colspan="6" class="text-center empty-state">Enter ciphertext and click "Crack Ciphertext Now" (or load a sample).</td></tr>';
    });
    on(elements.crackerInput, 'input', () => {
        if (elements.crackerLiveMode?.checked) {
            clearTimeout(liveCrackTimer);
            liveCrackTimer = setTimeout(() => runSmartCracker(true), 160);
        }
    });
    on(elements.crackerInput, 'keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runSmartCracker(false); }
    });
    on(elements.crackerShiftDigits, 'change', () => { if (elements.crackerInput?.value.trim()) runSmartCracker(true); });
    on(elements.candidateSearch, 'input', () => { if (state.lastCandidates.length) renderCandidateRows(state.lastCandidates); });
    on(elements.btnLoadSampleEncrypted, 'click', () => {
        if (elements.crackerInput) elements.crackerInput.value = transformCaesar(SAMPLE_PRESETS.rome_history, 7, false, true);
        runSmartCracker(false);
        showToast('Loaded Caesar Shift +7 sample & cracked it!', 'info');
    });

    elements.freqSourcePills.forEach(pill => on(pill, 'click', () => {
        const src = pill.getAttribute('data-source');
        if (src === 'input' || src === 'output' || src === 'cracker') state.freqSource = src;
        elements.freqSourcePills.forEach(p => p.classList.toggle('active', p === pill));
        renderFrequencyChart();
    }));
    on(elements.btnAlignPeakE, 'click', () => {
        const text = getFrequencyTextSource().toUpperCase().replace(/[^A-Z]/g, '');
        if (!text) return showToast('No letters available to analyze.', 'error');
        const counts = {};
        for (const c of text) counts[c] = (counts[c] || 0) + 1;
        const topChar = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
        const guessedShift = ((topChar.charCodeAt(0) - 65 - 4) % 26 + 26) % 26;
        if (guessedShift === 0) return showToast("Peak letter is already 'E' — this text may already be plaintext!", 'info');
        openCrackedInWorkstation(guessedShift, getFrequencyTextSource());
        showToast(`Aligned '${topChar}' → 'E' (testing Shift +${guessedShift})`, 'success');
    });

    on(window, 'keydown', (e) => {
        if (e.key === 'Escape' && elements.helpModal && !elements.helpModal.classList.contains('hidden')) {
            return elements.helpModal.classList.add('hidden');
        }
        if (e.altKey) {
            const tabMap = { 1: 'workstation', 2: 'cracker', 3: 'frequency', 4: 'docs' };
            if (tabMap[e.key]) switchTab(tabMap[e.key]);
            else if (e.key.toLowerCase() === 's' && elements.btnSwap) { e.preventDefault(); elements.btnSwap.click(); }
        }
    });
    on(window, 'resize', () => { drawCipherWheel(); renderFrequencyChart(); });

    setupInteractiveWheel();
    setupFrequencyChartInteraction();
    initMathPlayground();
    loadFromShareHash();
    renderHistoryList();
}

const boot = () => { initializeEvents(); executeTransform(); };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
