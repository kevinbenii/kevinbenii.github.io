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
  // Common words that nearly always take ɛ or ɔ, keyed by how they look on a plain keyboard. Chosen by hand and kept only
  // when at least 85% of uses in the MAFAND-MT training text have this spelling; ambiguous ones (den, sen, wope) are out.
  const WORDS = new Map(('eye:ɛyɛ ete:ɛte ono:ɔno eno:ɛno ena:ɛna mepe:mepɛ ope:ɔpɛ yepe:yɛpɛ odo:ɔdɔ yefre:yɛfrɛ mesre:mesrɛ kyerew:kyerɛw '
    + 'okyena:ɔkyena obaa:ɔbaa obarima:ɔbarima ohene:ɔhene se:sɛ won:wɔn ye:yɛ yen:yɛn ewo:ɛwɔ asem:asɛm oman:ɔman aye:ayɛ ese:ɛsɛ kyere:kyerɛ ode:ɔde '
    + 'senea:sɛnea nsem:nsɛm pe:pɛ nye:nyɛ yede:yɛde bone:bɔne owo:ɔwɔ oye:ɔyɛ ema:ɛma kese:kɛse ntem:ntɛm hwe:hwɛ ebeye:ɛbɛyɛ yewo:yɛwɔ mmoden:mmɔden '
    + 'okaa:ɔkaa kooto:kɔɔto okwan:ɔkwan nneema:nneɛma ohwe:ɔhwɛ eda:ɛda efa:ɛfa eka:ɛka oka:ɔka ote:ɔte').split(' ').map((w) => w.split(':')));
  const WORD = /[\p{L}\p{M}\p{N}_]+/gu;
  // Same capitals as typed: Eye -> Ɛyɛ, EYE -> ƐYƐ. Spellings have the same length, letter for letter.
  const likeTyped = (typed, twi) => Array.from(twi, (c, i) => (typed[i] !== typed[i].toLowerCase() ? c.toUpperCase() : c)).join('');
  // Words in the text that are on the list, in order of first use: [{ from, to, count }].
  function wordHints(text) {
    const found = new Map();
    for (const [w] of text.matchAll(WORD)) {
      const from = w.toLowerCase();
      if (WORDS.has(from)) found.set(from, (found.get(from) || 0) + 1);
    }
    return [...found].map(([from, count]) => ({ from, to: WORDS.get(from), count }));
  }
  const applyHints = (text, picked) => text.replace(WORD, (w) => (picked.has(w.toLowerCase()) ? likeTyped(w, WORDS.get(w.toLowerCase())) : w));
  const $ = (id) => document.getElementById(id);
  const input = $('sp-in'), res = $('sp-res'), note = $('sp-note');
  if (!input) return;
  let ex = 0;
  const copied = $('sp-copied');
  let lastOut = '';
  const hintBox = $('sp-hints'), hintList = $('sp-hint-list');
  function useHints(picked) {
    const n = wordHints(input.value).filter((h) => picked.has(h.from)).reduce((sum, h) => sum + h.count, 0);
    input.value = applyHints(input.value, picked);
    show(normalize(input.value), 'fix');
    copied.textContent = `${n} word${n === 1 ? '' : 's'} changed.`;
    (hintList.querySelector('button') || $('sp-copy')).focus(); // the pressed button is gone
  }
  function showHints() {
    const hints = wordHints(input.value);
    hintBox.hidden = hints.length === 0;
    const button = (text, label, picked) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'kb-btn kb-btn--secondary kb-btn--sm';
      b.textContent = text;
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', () => useHints(picked));
      return b;
    };
    const buttons = hints.map((h) => button(`${h.from} \u2192 ${h.to}${h.count > 1 ? ` (${h.count})` : ''}`, `Change ${h.from} to ${h.to}`, new Set([h.from])));
    if (hints.length > 1) buttons.push(button('Change all', 'Change all suggested words', new Set(hints.map((h) => h.from))));
    hintList.replaceChildren(...buttons);
  }
  input.addEventListener('input', showHints);
  function show(out, mode) {
    showHints();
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
  // Letter keys: put ɛ, ɔ or a capital at the cursor (replacing any selection) and refresh the result.
  for (const key of $('sp-keys').querySelectorAll('button[data-ch]')) {
    key.addEventListener('mousedown', (e) => e.preventDefault()); // keep the cursor in the text box
    key.addEventListener('click', () => {
      const { selectionStart: from, selectionEnd: to } = input;
      if (input.value.length - (to - from) + 1 > MAX) { copied.textContent = 'The text box is full.'; return; }
      input.setRangeText(key.dataset.ch, from, to, 'end');
      input.focus();
      show(normalize(input.value), 'fix');
    });
  }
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
  // Share link: the text travels in the #fragment, which browsers never send to the server.
  const HASH_KEY = '#text=';
  const MAX_LINK = 6000;
  function textFromHash(hash) {
    if (typeof hash !== 'string' || !hash.startsWith(HASH_KEY) || hash.length > MAX_LINK) return null;
    try {
      const t = clean(decodeURIComponent(hash.slice(HASH_KEY.length)));
      return t.trim() ? t : null;
    } catch {
      return null;
    }
  }
  $('sp-share').addEventListener('click', async () => {
    const text = clean(input.value).trim();
    if (!text) { copied.textContent = 'Type some Twi first.'; return; }
    const hash = HASH_KEY + encodeURIComponent(text);
    if (hash.length > MAX_LINK) { copied.textContent = 'This text is too long for a link. Copy the result instead.'; return; }
    history.replaceState(null, '', hash);
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      copied.textContent = 'Link copied. Anyone who opens it sees this text in the helper.';
    } catch {
      copied.textContent = 'Link is in the address bar. Copy it from there.';
    }
  });
  // Printable practice sheet: the text as typed, with ɛ/ɔ, and in keyboard form, plus lines to copy it out by hand.
  // Built with textContent only and appended to <body> just for printing; removed again after printing.
  function buildSheet() {
    const typed = clean(input.value).trim();
    const sheet = document.createElement('section');
    sheet.className = 'sp-sheet';
    sheet.id = 'sp-sheet';
    const add = (tag, text, cls) => { const n = document.createElement(tag); n.textContent = text; if (cls) n.className = cls; sheet.append(n); return n; };
    add('h1', 'Twi spelling practice');
    add('p', 'Twi Bridge spelling helper \u00b7 kevinbenii.github.io/twi-bridge', 'sp-sheet-note');
    add('h2', 'As typed');
    add('p', typed, 'sp-sheet-text');
    add('h2', 'With Twi letters (\u025b, \u0254)');
    add('p', normalize(typed), 'sp-sheet-text');
    add('h2', 'Keyboard form (\u025b\u2192e, \u0254\u2192o)');
    add('p', fold(typed), 'sp-sheet-text');
    add('h2', 'Copy it out with \u025b and \u0254');
    for (let i = 0; i < 4; i++) add('div', '', 'sp-sheet-line');
    add('p', 'Letters: \u025b sounds like the e in "bed"; \u0254 sounds like the aw in "law". Capitals: \u0190, \u0186.', 'sp-sheet-note');
    return sheet;
  }
  function cleanupPrint() {
    document.body.classList.remove('print-sheet');
    $('sp-sheet')?.remove();
  }
  $('sp-print').addEventListener('click', () => {
    if (!clean(input.value).trim()) { copied.textContent = 'Type some Twi first.'; return; }
    cleanupPrint();
    document.body.append(buildSheet());
    document.body.classList.add('print-sheet');
    copied.textContent = '';
    window.print();
  });
  window.addEventListener('afterprint', cleanupPrint);
  function loadFromHash() {
    const t = textFromHash(location.hash);
    if (t === null) return false;
    input.value = t;
    show(normalize(t), 'fix');
    return true;
  }
  window.addEventListener('hashchange', loadFromHash);
  if (!loadFromHash()) show(normalize(input.value), 'fix');
})();
