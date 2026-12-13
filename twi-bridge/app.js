// Twi spelling helper: a browser port of twibridge/orthography.py. Runs locally; no network.
'use strict';
(function () {
  const MAX = 2000;
  const CONFUSABLES = { 'ε': 'ɛ', 'Ε': 'Ɛ', 'ↄ': 'ɔ', 'Ↄ': 'Ɔ', '‘': "'", '’': "'", '“': '"', '”': '"' };
  const FOLD = { 'ɛ': 'e', 'Ɛ': 'E', 'ɔ': 'o', 'Ɔ': 'O' };
  const SPECIAL = new Set(['ɛ', 'Ɛ', 'ɔ', 'Ɔ']);
  const EXAMPLES = [
    'Εte sεn? Me din de Kevin. Mepε sε mesua Twi.',
    'Ↄkↄɔ fie. Yεfrε no Kwame.',
    'Ete sen? Me ho ye. Meda wo ase.',
  ];
  const clean = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').slice(0, MAX);
  const normalize = (t) => Array.from(clean(t).normalize('NFC'), (c) => CONFUSABLES[c] || c).join('').replace(/\s+/g, ' ').trim();
  const stripMarks = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC');
  const fold = (t) => Array.from(stripMarks(normalize(t)), (c) => FOLD[c] || c).join('');
  const rate = (t) => {
    const letters = Array.from(t).filter((c) => /\p{L}/u.test(c));
    return letters.length ? letters.filter((c) => SPECIAL.has(c)).length / letters.length : 0;
  };
  const $ = (id) => document.getElementById(id);
  const input = $('sp-in'), res = $('sp-res'), note = $('sp-note');
  if (!input) return;
  let ex = 0;
  const copied = $('sp-copied');
  let lastOut = '';
  function show(out, mode) {
    lastOut = out || '';
    copied.textContent = '';
    res.textContent = out || '(empty)';
    const changed = Array.from(clean(input.value).normalize('NFC')).filter((c) => CONFUSABLES[c]).length;
    const r = rate(normalize(input.value));
    let msg = `ɛ/ɔ make up ${(r * 100).toFixed(1)}% of letters (news Twi averages about 12%).`;
    if (mode === 'fix') msg = `${changed} look-alike character${changed === 1 ? '' : 's'} replaced. ` + msg;
    if (mode === 'fix' && r === 0 && out.length >= 20) msg += ' This looks typed without ɛ/ɔ; check words like ɛyɛ and ɔno.';
    if (mode === 'fold') msg = 'Keyboard form: what the text looks like with ɛ/ɔ and tone marks removed. Scoring both forms shows how much a system is penalised for spelling alone.';
    note.textContent = msg;
  }
  $('sp-fix').addEventListener('click', () => show(normalize(input.value), 'fix'));
  $('sp-fold').addEventListener('click', () => show(fold(input.value), 'fold'));
  $('sp-ex').addEventListener('click', () => { ex = (ex + 1) % EXAMPLES.length; input.value = EXAMPLES[ex]; show(normalize(input.value), 'fix'); });
  // Copy only the result text (no note). Falls back to selecting it when the clipboard is unavailable.
  $('sp-copy').addEventListener('click', async () => {
    if (!lastOut) { copied.textContent = 'Nothing to copy yet.'; return; }
    try {
      await navigator.clipboard.writeText(lastOut);
      copied.textContent = 'Copied to your clipboard.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(res);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      copied.textContent = 'Selected. Press Ctrl+C (or Cmd+C) to copy.';
    }
  });
  show(normalize(input.value), 'fix');
})();
