/* ─────────────────────────────────────────
   Calculator — script.js
   ───────────────────────────────────────── */

(function () {
  'use strict';

  // ── DOM refs ─────────────────────────────
  const displayEl   = document.querySelector('.display');
  const historyEl   = document.getElementById('history');
  const expressionEl = document.getElementById('expression');
  const resultEl    = document.getElementById('result');
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon   = themeToggle.querySelector('.theme-icon');

  // ── State ────────────────────────────────
  let expression     = '';   // Raw expression string (uses real operators: *, /)
  let displayExpr    = '';   // Human-readable expression (shows ×, ÷, −)
  let justEvaluated  = false;
  let historyLine    = '';
  let isDark         = true;

  // ── Display helpers ──────────────────────
  const operatorMap = { '*': '×', '/': '÷', '-': '−' };
  const reverseMap  = { '×': '*', '÷': '/', '−': '-' };

  function toDisplay(raw) {
    return raw
      .replace(/\*/g, '×')
      .replace(/\//g, '÷')
      .replace(/-/g, '−');
  }

  function setResultSize(text) {
    resultEl.classList.remove('long', 'very-long');
    if (text.length > 14) resultEl.classList.add('very-long');
    else if (text.length > 9)  resultEl.classList.add('long');
  }

  function updateDisplay() {
    expressionEl.textContent = toDisplay(expression);
    historyEl.textContent    = historyLine;
    displayEl.classList.remove('error');
    setResultSize(resultEl.textContent);
  }

  function showResult(value) {
    resultEl.textContent = value;
    setResultSize(String(value));
  }

  function showError(msg = 'Error') {
    resultEl.textContent = msg;
    displayEl.classList.add('error');
    setResultSize(msg);
  }

  // ── Core logic ───────────────────────────
  function appendValue(val) {
    if (justEvaluated) {
      // After = : typing a number starts fresh; typing an operator continues
      if (/[0-9.]/.test(val)) {
        expression  = '';
        historyLine = '';
      }
      justEvaluated = false;
    }

    // Prevent double decimal in the current number segment
    if (val === '.') {
      const parts = expression.split(/[\+\-\*\/]/);
      const cur   = parts[parts.length - 1];
      if (cur.includes('.')) return;
      if (cur === '') expression += '0';
    }

    // Prevent leading zeros (e.g. "07")
    if (val === '0') {
      const parts = expression.split(/[\+\-\*\/]/);
      const cur   = parts[parts.length - 1];
      if (cur === '0') return;
    }

    // Replace consecutive operator
    if (/[\+\-\*\/]/.test(val) && expression && /[\+\-\*\/]$/.test(expression)) {
      expression = expression.slice(0, -1);
    }

    expression += val;
    showResult(toDisplay(expression));
    updateDisplay();
  }

  function calculate() {
    if (!expression || /[\+\-\*\/]$/.test(expression)) return;

    const safe = expression
      .replace(/[^0-9+\-*/.()]/g, '')   // strip unexpected chars
      .replace(/÷/g, '/')
      .replace(/×/g, '*')
      .replace(/−/g, '-');

    try {
      // eslint-disable-next-line no-new-func
      const raw = Function('"use strict"; return (' + safe + ')')();
      if (!isFinite(raw)) throw new Error('Infinity');

      const rounded = parseFloat(raw.toPrecision(12));
      const result  = String(rounded);

      historyLine = toDisplay(expression) + ' =';
      expression  = result;
      justEvaluated = true;

      showResult(result);
      historyEl.textContent = historyLine;
      expressionEl.textContent = '';
      displayEl.classList.remove('error');
      setResultSize(result);
    } catch {
      historyLine = toDisplay(expression) + ' =';
      historyEl.textContent = historyLine;
      expressionEl.textContent = '';
      showError('Error');
    }
  }

  function clearAll() {
    expression    = '';
    displayExpr   = '';
    historyLine   = '';
    justEvaluated = false;
    showResult('0');
    historyEl.textContent    = '';
    expressionEl.textContent = '';
    displayEl.classList.remove('error');
    setResultSize('0');
  }

  function backspace() {
    if (justEvaluated) { clearAll(); return; }
    expression = expression.slice(0, -1);
    const display = expression ? toDisplay(expression) : '0';
    showResult(display);
    expressionEl.textContent = '';
    displayEl.classList.remove('error');
    setResultSize(display);
  }

  function applyPercent() {
    if (!expression) return;
    try {
      // eslint-disable-next-line no-new-func
      const val = Function('"use strict"; return (' + expression + ')')();
      const pct = parseFloat((val / 100).toPrecision(12));
      expression = String(pct);
      showResult(expression);
      expressionEl.textContent = '';
      updateDisplay();
    } catch { showError(); }
  }

  function applySqrt() {
    if (!expression) return;
    try {
      // eslint-disable-next-line no-new-func
      const val = Function('"use strict"; return (' + expression + ')')();
      if (val < 0) throw new Error('Negative sqrt');
      const result = parseFloat(Math.sqrt(val).toPrecision(12));
      historyLine   = '√(' + toDisplay(expression) + ') =';
      expression    = String(result);
      justEvaluated = true;
      showResult(expression);
      historyEl.textContent    = historyLine;
      expressionEl.textContent = '';
      displayEl.classList.remove('error');
      setResultSize(expression);
    } catch { showError(); }
  }

  function applySquare() {
    if (!expression) return;
    try {
      // eslint-disable-next-line no-new-func
      const val    = Function('"use strict"; return (' + expression + ')')();
      const result = parseFloat((val * val).toPrecision(12));
      historyLine   = '(' + toDisplay(expression) + ')² =';
      expression    = String(result);
      justEvaluated = true;
      showResult(expression);
      historyEl.textContent    = historyLine;
      expressionEl.textContent = '';
      displayEl.classList.remove('error');
      setResultSize(expression);
    } catch { showError(); }
  }

  // ── Button click handler ─────────────────
  document.querySelector('.btn-grid').addEventListener('click', function (e) {
    const btn = e.target.closest('.btn');
    if (!btn) return;

    const val    = btn.dataset.value;
    const action = btn.dataset.action;

    if (val !== undefined)  appendValue(val);
    if (!action) return;

    switch (action) {
      case 'clear':     clearAll();     break;
      case 'backspace': backspace();    break;
      case 'equals':    calculate();    break;
      case 'percent':   applyPercent(); break;
      case 'sqrt':      applySqrt();    break;
      case 'square':    applySquare();  break;
    }
  });

  // ── Keyboard support ─────────────────────
  const keyMap = {
    '0':'0','1':'1','2':'2','3':'3','4':'4',
    '5':'5','6':'6','7':'7','8':'8','9':'9',
    '.':'.', '+':'+', '-':'-', '*':'*', '/':'/'
  };
  const keyActionMap = {
    'Enter':     'equals',
    '=':         'equals',
    'Backspace': 'backspace',
    'Escape':    'clear',
    '%':         'percent',
  };

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    let triggered = null;

    if (keyMap[e.key] !== undefined) {
      appendValue(keyMap[e.key]);
      triggered = findBtnByValue(keyMap[e.key]);
    } else if (keyActionMap[e.key]) {
      const action = keyActionMap[e.key];
      triggered = document.querySelector(`[data-action="${action}"]`);
      switch (action) {
        case 'equals':    calculate();    break;
        case 'backspace': backspace();    break;
        case 'clear':     clearAll();     break;
        case 'percent':   applyPercent(); break;
      }
    }

    if (triggered) flashBtn(triggered);
  });

  function findBtnByValue(val) {
    return document.querySelector(`[data-value="${CSS.escape(val)}"]`);
  }

  function flashBtn(el) {
    el.classList.add('key-active');
    setTimeout(() => el.classList.remove('key-active'), 140);
  }

  // ── Theme toggle ─────────────────────────
  themeToggle.addEventListener('click', function () {
    isDark = !isDark;
    document.body.classList.toggle('light', !isDark);
    themeIcon.textContent = isDark ? '☀️' : '🌙';
  });

  // ── Init ─────────────────────────────────
  showResult('0');
})();
