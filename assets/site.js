/* Site UI: mobile menu, active section, command menu (Ctrl/Cmd K), copy email, toast. */
(function () {
  'use strict';
  // The address lives once, in the page's contact link.
  var mailLink = document.querySelector('a.big-mail');
  var EMAIL = mailLink ? mailLink.getAttribute('href').replace(/^mailto:/, '') : '';
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  var hintText = isMac ? '⌘ K' : 'Ctrl K';
  ['kbdHint', 'kbdHint2'].forEach(function (id) { var el = document.getElementById(id); if (el) el.textContent = hintText; });
  var chartHint = document.querySelector('.signal-foot .hint');
  if (chartHint && window.matchMedia && matchMedia('(hover: none)').matches) chartHint.textContent = 'Tap the chart to force a regime switch';

  // ---------- toast ----------
  var toastEl = document.getElementById('toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  // ---------- copy email ----------
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { if (document.execCommand('copy')) res(); else rej(); } catch (e) { rej(e); }
      document.body.removeChild(ta);
    });
  }
  function copyEmail(btn) {
    var text = (btn && btn.getAttribute('data-copy')) || EMAIL;
    if (!text) return;
    copyText(text).then(function () {
      toast('Email copied');
      if (btn) { btn.textContent = 'Copied'; btn.classList.add('done'); setTimeout(function () { btn.textContent = 'Copy'; btn.classList.remove('done'); }, 1600); }
    }, function () { toast(text); });
  }
  document.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { copyEmail(b); }); });

  // ---------- mobile menu ----------
  var menuBtn = document.getElementById('menuBtn'), mnav = document.getElementById('mnav');
  function setMenu(open) {
    if (!menuBtn || !mnav) return;
    mnav.hidden = !open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.classList.toggle('locked', open);
  }
  if (menuBtn && mnav) {
    menuBtn.addEventListener('click', function () { setMenu(mnav.hidden); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900 && !mnav.hidden) setMenu(false); });
  }

  // ---------- active section in the nav ----------
  var ids = ['about', 'work', 'community', 'log', 'spec', 'contact'];
  var links = document.querySelectorAll('.nav a, .mnav nav a');
  function mark(id) {
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  if ('IntersectionObserver' in window) {
    var visible = {};
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting; });
      var cur = null;
      for (var i = 0; i < ids.length; i++) if (visible[ids[i]]) { cur = ids[i]; break; }
      mark(cur);
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  // ---------- command menu ----------
  var box = document.getElementById('cmdk'), q = document.getElementById('cmdkQ'), list = document.getElementById('cmdkList');
  var openBtn = document.getElementById('cmdkBtn');
  if (!box || !q || !list) return;

  function smooth() { return document.documentElement.classList.contains('motion') ? 'smooth' : 'auto'; }
  function go(hash) { return function () { var el = document.querySelector(hash); if (el) el.scrollIntoView({ behavior: smooth() }); history.replaceState(null, '', hash); }; }
  function open(url) { return function () { window.open(url, '_blank', 'noopener'); }; }
  var CMDS = [
    { t: 'About', k: 'Section 01', a: go('#about'), s: 'bio coo ai4innov deepafrika' },
    { t: 'Work', k: 'Section 02', a: go('#work'), s: 'projects agricredit research credit' },
    { t: 'Talks & community', k: 'Section 03', a: go('#community'), s: 'indabax nairobi amld speaking' },
    { t: 'Log', k: 'Section 04', a: go('#log'), s: 'experience career' },
    { t: 'Spec sheet', k: 'Section 05', a: go('#spec'), s: 'skills stack education languages' },
    { t: 'Contact', k: 'Section 06', a: go('#contact'), s: 'email reach' },
    { t: 'Copy email address', k: 'Action', a: function () { copyEmail(null); }, s: 'mail clipboard' },
    { t: 'Write an email', k: 'Mail', a: function () { if (mailLink) mailLink.click(); }, s: 'contact' },
    { t: 'LinkedIn', k: 'Open ↗', a: open('https://www.linkedin.com/in/praise-amonye/'), s: 'profile connect' },
    { t: 'GitHub', k: 'Open ↗', a: open('https://github.com/amonyepraise-hub'), s: 'code repos' },
    { t: 'Hugging Face', k: 'Open ↗', a: open('https://huggingface.co/PraiseA'), s: 'models spaces hf' },
    { t: 'X', k: 'Open ↗', a: open('https://x.com/p_amonye'), s: 'twitter' },
    { t: 'AgriCredit Agent · live demo', k: 'Open ↗', a: open('https://huggingface.co/spaces/PraiseA/agricredit-agent'), s: 'agent demo space' },
    { t: 'AgriCredit Agent · video', k: 'Open ↗', a: open('https://youtu.be/Xq7xbSzWFhI'), s: 'youtube walkthrough' },
    { t: 'AgriCredit Agent · source', k: 'Open ↗', a: open('https://github.com/amonyepraise-hub/agricredit-agent'), s: 'code github' },
    { t: 'AMLD Africa 2026 talk', k: 'Open ↗', a: open('https://mlafrica.org/speakers/praise-amonye'), s: 'speaker credit scoring' },
    { t: 'Turn motion on or off', k: 'Setting', a: function () { var b = document.getElementById('mtoggle'); if (b) b.click(); }, s: 'animation reduce' },
    { t: 'Back to top', k: 'Action', a: function () { window.scrollTo({ top: 0, behavior: smooth() }); }, s: 'home start' }
  ];

  var shown = [], sel = 0, lastFocus = null;
  function render() {
    var term = q.value.trim().toLowerCase();
    shown = CMDS.filter(function (c) { return !term || (c.t + ' ' + c.k + ' ' + c.s).toLowerCase().indexOf(term) !== -1; });
    if (sel >= shown.length) sel = Math.max(0, shown.length - 1);
    list.innerHTML = '';
    if (!shown.length) { var li = document.createElement('li'); li.className = 'empty'; li.textContent = 'No match'; list.appendChild(li); q.removeAttribute('aria-activedescendant'); return; }
    shown.forEach(function (c, i) {
      var li = document.createElement('li');
      li.id = 'cmd-' + i; li.setAttribute('role', 'option');
      var a = document.createElement('span'); a.textContent = c.t;
      var b = document.createElement('span'); b.className = 'k'; b.textContent = c.k;
      li.appendChild(a); li.appendChild(b);
      li.addEventListener('mousemove', function () { if (sel !== i) { sel = i; paint(); } });
      li.addEventListener('click', function () { run(i); });
      list.appendChild(li);
    });
    paint();
  }
  function paint() {
    var items = list.querySelectorAll('[role="option"]');
    items.forEach(function (li, i) { li.setAttribute('aria-selected', i === sel ? 'true' : 'false'); });
    if (items[sel]) { q.setAttribute('aria-activedescendant', items[sel].id); items[sel].scrollIntoView({ block: 'nearest' }); }
  }
  function run(i) { var c = shown[i]; if (!c) return; closeK(); c.a(); }
  function openK() {
    if (!box.hidden) return;
    setMenu(false);
    lastFocus = document.activeElement;
    box.hidden = false; document.body.classList.add('locked');
    q.value = ''; sel = 0; render(); q.focus();
  }
  function closeK() {
    if (box.hidden) return;
    box.hidden = true; document.body.classList.remove('locked');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  q.addEventListener('input', function () { sel = 0; render(); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { sel = (sel + 1) % shown.length; paint(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { sel = (sel - 1 + shown.length) % shown.length; paint(); } }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  });
  box.addEventListener('mousedown', function (e) { if (e.target === box) closeK(); });
  if (openBtn) openBtn.addEventListener('click', openK);
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); if (box.hidden) openK(); else closeK(); return; }
    if (e.key === 'Escape') { if (!box.hidden) closeK(); else if (mnav && !mnav.hidden) { setMenu(false); menuBtn.focus(); } return; }
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === '/' && box.hidden && tag !== 'input' && tag !== 'textarea' && !e.target.isContentEditable) { e.preventDefault(); openK(); }
  });
})();
