/* Motion for amonyepraise-hub.github.io
   Every effect respects prefers-reduced-motion (the <html> element only gets
   the "motion" class when the visitor has not asked for reduced motion) and
   every canvas pauses when it is off screen or the tab is hidden. */
(function () {
  'use strict';
  var motion = document.documentElement.classList.contains('motion');
  var INK = '#ecebe6', INK2 = '#b8b7b1', MUTED = '#76756f', ACC = '#ff5f1f';
  var MONO = '"Geist Mono", ui-monospace, Consolas, monospace';
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#*+=';

  // Motion switch in the top bar: remembers the visitor's choice and reloads so every effect restarts cleanly.
  (function () {
    var b = document.getElementById('mtoggle'); if (!b) return;
    b.setAttribute('aria-pressed', motion ? 'true' : 'false');
    b.querySelector('b').textContent = motion ? 'On' : 'Off';
    b.addEventListener('click', function () {
      try { localStorage.setItem('motion', motion ? 'off' : 'on'); } catch (e) {}
      location.reload();
    });
  })();

  function glyph() { return GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn('motion:', e); } }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function erf(x) {
    var sg = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    return sg * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x));
  }
  function Phi(x) { return 0.5 * (1 + erf(x / Math.SQRT2)); }
  function pad(v, n) { v = String(Math.max(0, Math.round(v))); while (v.length < n) v = '0' + v; return v; }

  /* ---------- text decode ---------- */
  function decode(el, dur) {
    var fin = el.getAttribute('data-final');
    if (fin === null) { fin = el.textContent; el.setAttribute('data-final', fin); }
    if (!motion || el._running) { if (!el._running) el.textContent = fin; return; }
    el._running = true;
    var t0 = performance.now(), last = 0;
    (function fr(now) {
      var p = Math.min(1, (now - t0) / dur);
      if (now - last > 35 || p === 1) {
        last = now;
        var n = Math.floor(p * fin.length), out = '';
        for (var i = 0; i < fin.length; i++) {
          var c = fin[i];
          out += (i < n || c === ' ' || c === '·' || c === '.' || c === ',') ? c : glyph();
        }
        el.textContent = out;
      }
      if (p < 1) requestAnimationFrame(fr); else { el.textContent = fin; el._running = false; }
    })(t0);
  }

  // Name: letters lock into place left to right, each in a fixed-width cell so nothing jitters.
  safe(function () {
    var h = document.querySelector('.name');
    if (!h || !motion) return;
    var words = h.querySelectorAll('[data-name]');
    function run() {
      if (h.classList.contains('go')) return;
      var chars = [];
      words.forEach(function (w) {
        var txt = w.textContent; w.setAttribute('data-final', txt); w.textContent = '';
        for (var i = 0; i < txt.length; i++) {
          var c = document.createElement('span'); c.className = 'ch'; c.textContent = txt[i];
          w.appendChild(c); chars.push(c);
        }
      });
      chars.forEach(function (c) { c.style.width = c.getBoundingClientRect().width + 'px'; c.setAttribute('data-c', c.textContent); c.textContent = glyph(); });
      h.classList.add('go');
      var t0 = performance.now(), last = 0, LEAD = 260, STEP = 70;
      (function fr(now) {
        var done = false;
        if (now - last > 45) {
          last = now; done = true;
          var el = now - t0;
          chars.forEach(function (c, i) {
            if (el > LEAD + i * STEP) c.textContent = c.getAttribute('data-c');
            else { c.textContent = glyph(); done = false; }
          });
        }
        if (!done) requestAnimationFrame(fr);
        else words.forEach(function (w) { w.textContent = w.getAttribute('data-final'); });
      })(t0);
    }
    var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    Promise.race([ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(run, run);
  });

  // Hero tags decode on load; section labels decode as they scroll into view; nav labels on hover.
  safe(function () {
    document.querySelectorAll('.tags [data-decode]').forEach(function (el, i) { decode(el, 700 + i * 260); });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) {
          if (!en.isIntersecting) return;
          en.target.querySelectorAll('[data-decode]').forEach(function (el) { decode(el, 650); });
          io.unobserve(en.target);
        });
      }, { threshold: 0.5 });
      document.querySelectorAll('.sec-label, .system-main > .mono').forEach(function (t) { io.observe(t); });
    }
    document.querySelectorAll('.nav a em').forEach(function (em) {
      em.parentNode.addEventListener('mouseenter', function () { decode(em, 380); });
    });
  });

  /* ---------- scroll progress ---------- */
  safe(function () {
    var bar = document.getElementById('prog'); if (!bar) return;
    var pending = false;
    function upd() {
      pending = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')';
    }
    window.addEventListener('scroll', function () { if (!pending) { pending = true; requestAnimationFrame(upd); } }, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  });

  /* ---------- canvas simulations ---------- */
  var sims = [];
  function canvasSim(cv, o) {
    var s = { cv: cv, ctx: cv.getContext('2d'), W: 0, H: 0, vis: !('IntersectionObserver' in window), st: {}, o: o };
    s.size = function () {
      var b = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      var W = Math.max(1, Math.round(b.width)), H = Math.max(1, Math.round(b.height));
      if (W === s.W && H === s.H) return;
      s.W = W; s.H = H; cv.width = W * dpr; cv.height = H * dpr;
      s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (o.resize) o.resize(s);
      o.draw(s, performance.now());
    };
    o.init(s);
    s.size();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { s.vis = e[0].isIntersecting; }).observe(cv);
    if (window.ResizeObserver) new ResizeObserver(function () { s.size(); }).observe(cv);
    else window.addEventListener('resize', s.size);
    sims.push(s);
    return s;
  }
  function label(c, text, x, y, color, align) {
    c.font = '10px ' + MONO; c.fillStyle = color; c.textAlign = align || 'left'; c.textBaseline = 'alphabetic';
    c.fillText(text, x, y);
  }

  // Hero dot field: a slow travelling wave, and a lens + crosshair that follows the cursor.
  safe(function () {
    var wrap = document.querySelector('.field-wrap'), cv = document.getElementById('field');
    if (!wrap || !cv) return;
    var GAP = 24, R = 150;
    var f = canvasSim(cv, {
      init: function (s) { s.st = { px: -9999, py: -9999, tx: -9999, ty: -9999, on: false, a: 0 }; },
      step: function (s) {
        var st = s.st;
        st.px += (st.tx - st.px) * 0.2; st.py += (st.ty - st.py) * 0.2;
        st.a += ((st.on ? 1 : 0) - st.a) * 0.08;
      },
      draw: function (s, t) {
        var c = s.ctx, st = s.st, W = s.W, H = s.H, tt = motion ? t * 0.0011 : 0, hot = [];
        c.clearRect(0, 0, W, H);
        c.fillStyle = INK;
        for (var y = GAP / 2; y < H; y += GAP) {
          for (var x = GAP / 2; x < W; x += GAP) {
            var wv = 0.5 + 0.5 * Math.sin(x * 0.011 + y * 0.007 - tt);
            var al = 0.06 + 0.08 * wv * wv * wv, sz = 1.2, ox = 0, oy = 0;
            if (st.a > 0.01) {
              var dx = x - st.px, dy = y - st.py, d2 = dx * dx + dy * dy;
              if (d2 < R * R) {
                var d = Math.sqrt(d2) || 1, k = 1 - d / R; k = k * k * st.a;
                ox = dx / d * k * 10; oy = dy / d * k * 10; al += k * 0.6; sz += k * 1.6;
                if (k > 0.35) { hot.push(x + ox, y + oy, sz, al); continue; }
              }
            }
            c.globalAlpha = al; c.fillRect(x + ox - sz / 2, y + oy - sz / 2, sz, sz);
          }
        }
        c.fillStyle = ACC;
        for (var i = 0; i < hot.length; i += 4) { c.globalAlpha = Math.min(1, hot[i + 3]); c.fillRect(hot[i] - hot[i + 2] / 2, hot[i + 1] - hot[i + 2] / 2, hot[i + 2], hot[i + 2]); }
        if (st.a > 0.02) {
          c.globalAlpha = 0.1 * st.a; c.fillStyle = INK;
          c.fillRect(0, Math.round(st.py), W, 1); c.fillRect(Math.round(st.px), 0, 1, H);
          c.globalAlpha = 0.9 * st.a;
          label(c, 'X ' + pad(st.px, 4) + '  Y ' + pad(st.py, 4), st.px + 12, st.py - 10, ACC);
        }
        c.globalAlpha = 1;
      }
    });
    wrap.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || !motion) return;
      var r = wrap.getBoundingClientRect(), st = f.st;
      st.tx = e.clientX - r.left; st.ty = e.clientY - r.top;
      if (!st.on) { st.px = st.tx; st.py = st.ty; }
      st.on = true;
    });
    wrap.addEventListener('pointerleave', function () { f.st.on = false; });
  });

  // A: Monte Carlo loss distribution for a 100-loan book (one-factor default model) with a live VaR95.
  safe(function () {
    var cv = document.querySelector('canvas[data-sim="loss"]'); if (!cv) return;
    var N = 100, PD = 0.04, RHO = 0.2, K = -1.7507, BINS = 34, MAXN = 3200;
    function sample(st) {
      var p = Phi((K - Math.sqrt(RHO) * gauss()) / Math.sqrt(1 - RHO)), L = 0;
      for (var i = 0; i < N; i++) if (Math.random() < p) L++;
      st.h[Math.min(BINS - 1, L)]++; st.n++;
    }
    canvasSim(cv, {
      init: function (s) {
        s.st = { h: [], n: 0, hold: 0 };
        for (var i = 0; i < BINS; i++) s.st.h.push(0);
        for (var j = 0; j < (motion ? 400 : MAXN); j++) sample(s.st);
      },
      step: function (s, dt) {
        var st = s.st;
        if (st.n >= MAXN) {
          st.hold += dt;
          if (st.hold > 1800) { for (var i = 0; i < BINS; i++) st.h[i] = 0; st.n = 0; st.hold = 0; }
          return;
        }
        for (var k = 0; k < 14; k++) sample(st);
      },
      draw: function (s) {
        var c = s.ctx, st = s.st, W = s.W, H = s.H, top = 22, bot = H - 8, l = 8, r = W - 8;
        c.clearRect(0, 0, W, H);
        var mx = 1, cum = 0, v = BINS - 1;
        for (var i = 0; i < BINS; i++) if (st.h[i] > mx) mx = st.h[i];
        for (var j = 0; j < BINS; j++) { cum += st.h[j]; if (cum >= 0.95 * st.n) { v = j; break; } }
        var bw = (r - l) / BINS;
        for (var b = 0; b < BINS; b++) {
          var hh = (bot - top) * st.h[b] / mx;
          c.fillStyle = b >= v ? ACC : INK; c.globalAlpha = b >= v ? 0.85 : 0.5;
          c.fillRect(l + b * bw + 1, bot - hh, Math.max(1, bw - 2), hh);
        }
        c.globalAlpha = 1;
        var vx = Math.round(l + v * bw) + 0.5;
        c.strokeStyle = ACC; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(vx, top - 2); c.lineTo(vx, bot); c.stroke(); c.setLineDash([]);
        label(c, 'DEFAULTS / 100 LOANS', l, 14, MUTED);
        label(c, 'VaR95 ' + v + ' · n=' + pad(st.n, 4), r, 14, ACC, 'right');
      }
    });
  });

  // B: sovereign-AI router. Sensitive requests stay on local hardware; the rest may go to the cloud.
  safe(function () {
    var cv = document.querySelector('canvas[data-sim="router"]'); if (!cv) return;
    var SPEED = 1 / 1500;
    function pts(s) {
      var mid = Math.round((22 + s.H - 10) / 2) + 2;
      return { S: [14, mid], R: [Math.round(s.W * 0.42), mid], L: [s.W - 16, 36], C: [s.W - 16, s.H - 22] };
    }
    function spawn(st, t) { st.p.push({ t: t || 0, sens: Math.random() < 0.6, counted: false }); }
    canvasSim(cv, {
      init: function (s) {
        s.st = { p: [], acc: 0, loc: 0, tot: 0, pulse: 0 };
        for (var i = 0; i < 7; i++) spawn(s.st, i / 7);
      },
      step: function (s, dt) {
        var st = s.st;
        st.acc += dt;
        if (st.acc > 330 + Math.random() * 120) { st.acc = 0; spawn(st); }
        st.pulse = Math.max(0, st.pulse - dt / 400);
        for (var i = st.p.length - 1; i >= 0; i--) {
          var q = st.p[i]; q.t += dt * SPEED;
          if (q.t >= 0.5 && !q.counted) { q.counted = true; st.tot++; if (q.sens) st.loc++; st.pulse = 1; }
          if (q.t >= 1) st.p.splice(i, 1);
        }
      },
      draw: function (s) {
        var c = s.ctx, st = s.st, P = pts(s);
        c.clearRect(0, 0, s.W, s.H);
        c.lineWidth = 1;
        function line(a, b, col, al) { c.strokeStyle = col; c.globalAlpha = al; c.beginPath(); c.moveTo(a[0], a[1] + 0.5); c.lineTo(b[0], b[1] + 0.5); c.stroke(); }
        line(P.S, P.R, INK, 0.25); line(P.R, P.L, ACC, 0.45); line(P.R, P.C, INK, 0.25);
        c.globalAlpha = 1;
        function node(p, col, sz) { c.fillStyle = col; c.fillRect(p[0] - sz / 2, p[1] - sz / 2, sz, sz); }
        if (st.pulse > 0) { c.strokeStyle = ACC; c.globalAlpha = st.pulse * 0.8; c.strokeRect(P.R[0] - 7 - st.pulse * 3, P.R[1] - 7 - st.pulse * 3, 14 + st.pulse * 6, 14 + st.pulse * 6); c.globalAlpha = 1; }
        node(P.S, INK2, 6); node(P.R, INK, 8); node(P.L, ACC, 7); node(P.C, MUTED, 7);
        st.p.forEach(function (q) {
          var a, b, u;
          if (q.t < 0.5) { a = P.S; b = P.R; u = q.t * 2; } else { a = P.R; b = q.sens ? P.L : P.C; u = (q.t - 0.5) * 2; }
          c.fillStyle = q.sens ? ACC : INK;
          c.fillRect(a[0] + (b[0] - a[0]) * u - 2, a[1] + (b[1] - a[1]) * u - 2, 4, 4);
        });
        label(c, 'REQ', P.S[0] - 6, P.S[1] + 16, MUTED);
        label(c, 'ROUTER', P.R[0], P.R[1] + 18, MUTED, 'center');
        label(c, 'LOCAL', P.L[0] + 4, P.L[1] - 8, ACC, 'right');
        label(c, 'CLOUD', P.C[0] + 4, P.C[1] + 16, MUTED, 'right');
        label(c, 'ROUTE BY SENSITIVITY', 8, 14, MUTED);
        var pct = st.tot ? Math.round(100 * st.loc / st.tot) : 60;
        label(c, pct + '% ON-PREM', s.W - 8, 14, ACC, 'right');
      }
    });
  });

  // C: a tonal-language signal. Pitch contour (H, L, LH, HL tones) above its speech waveform.
  safe(function () {
    var cv = document.querySelector('canvas[data-sim="tone"]'); if (!cv) return;
    var STEP = 3, TONES = [['H', 0.82, 0.82], ['L', 0.25, 0.25], ['LH', 0.25, 0.82], ['HL', 0.82, 0.3]];
    function gen(st) {
      var g = st.g;
      if (g.gap > 0) { g.gap--; return { f0: null, amp: 0.04 * Math.random() }; }
      if (g.k >= g.len) {
        g.tone = TONES[(Math.random() * TONES.length) | 0]; g.len = 14 + ((Math.random() * 10) | 0); g.k = 0;
        g.gap = 3 + ((Math.random() * 5) | 0);
        return { f0: null, amp: 0.04 * Math.random() };
      }
      var u = g.k / g.len, sm = u * u * (3 - 2 * u), env = Math.pow(Math.sin(Math.PI * (g.k + 0.5) / g.len), 0.7);
      var col = {
        f0: g.tone[1] + (g.tone[2] - g.tone[1]) * sm + (Math.random() - 0.5) * 0.03,
        amp: env * (0.55 + 0.45 * Math.random()),
        tag: g.k === Math.floor(g.len / 2) ? g.tone[0] : null
      };
      g.k++;
      if (g.k >= g.len) g.k = g.len;
      return col;
    }
    function cap(s) { return Math.ceil(s.W / STEP) + 2; }
    canvasSim(cv, {
      init: function (s) { s.st = { cols: [], acc: 0, g: { gap: 0, k: 99, len: 0, tone: TONES[0] } }; },
      resize: function (s) { var st = s.st; while (st.cols.length < cap(s)) st.cols.push(gen(st)); while (st.cols.length > cap(s)) st.cols.shift(); },
      step: function (s, dt) {
        var st = s.st; st.acc += dt;
        while (st.acc > 42) { st.acc -= 42; st.cols.push(gen(st)); if (st.cols.length > cap(s)) st.cols.shift(); }
      },
      draw: function (s) {
        var c = s.ctx, st = s.st, W = s.W, H = s.H, x0 = W - (st.cols.length - 1) * STEP;
        var cTop = 30, cBot = 50, wy = H - 17, wa = 11;
        c.clearRect(0, 0, W, H);
        c.fillStyle = INK; c.globalAlpha = 0.5;
        for (var i = 0; i < st.cols.length; i++) {
          var a = Math.max(0.5, st.cols[i].amp * wa);
          c.fillRect(x0 + i * STEP, wy - a, 1, a * 2);
        }
        c.globalAlpha = 1; c.strokeStyle = ACC; c.lineWidth = 1.5; c.beginPath();
        var pen = false;
        for (var j = 0; j < st.cols.length; j++) {
          var f = st.cols[j].f0;
          if (f === null) { pen = false; continue; }
          var x = x0 + j * STEP, y = cBot - f * (cBot - cTop);
          if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; }
        }
        c.stroke();
        for (var k = 0; k < st.cols.length; k++) {
          var cl = st.cols[k];
          if (cl.tag && cl.f0 !== null) label(c, cl.tag, x0 + k * STEP, cBot - cl.f0 * (cBot - cTop) - 5, INK2, 'center');
        }
        label(c, 'PITCH · TONE CONTOUR', 8, 14, MUTED);
        label(c, 'FONGBE', W - 8, 14, ACC, 'right');
      }
    });
  });

  var lastT = 0;
  function loop(t) {
    var dt = lastT ? Math.min(64, t - lastT) : 16; lastT = t;
    if (!document.hidden) {
      for (var i = 0; i < sims.length; i++) {
        var s = sims[i];
        if (s.vis) { s.o.step(s, dt, t); s.o.draw(s, t); }
      }
    }
    requestAnimationFrame(loop);
  }
  if (motion && sims.length) requestAnimationFrame(loop);

  /* ---------- AgriCredit pipeline: runs case after case, pausing at the human gate ---------- */
  safe(function () {
    var pipe = document.querySelector('.pipeline'), stat = document.getElementById('pipeState');
    if (!pipe || !stat || !motion) return;
    var lis = pipe.querySelectorAll('li'), box = stat.parentNode;
    var names = ['Policy', 'Plan', 'Evidence', 'Stress test', 'Sufficiency', 'Human gate'];
    var vis = false, i = -1, caseNo = 41;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(pipe);
    else vis = true;
    function set(html, hold) { stat.innerHTML = html; box.classList.toggle('hold', !!hold); }
    function id() { return 'Case ' + pad(caseNo, 3); }
    function next() {
      if (!vis || document.hidden) { setTimeout(next, 400); return; }
      i++;
      if (i < lis.length) {
        if (i > 0) { lis[i - 1].classList.remove('cur'); lis[i - 1].classList.add('done'); }
        lis[i].classList.add('cur');
        if (i === lis.length - 1) {
          lis[i].classList.add('wait');
          set(id() + ' · <b>awaiting officer approval</b>', true);
          setTimeout(next, 2600);
        } else {
          set(id() + ' · <b>' + pad(i + 1, 2) + '/06 ' + names[i] + '</b>');
          setTimeout(next, 900);
        }
      } else if (i === lis.length) {
        var g = lis[lis.length - 1]; g.classList.remove('cur', 'wait'); g.classList.add('done');
        set(caseNo % 4 === 0 ? id() + ' · <b>rejected by officer · run ended</b>' : id() + ' · <b>approved · released to outbox</b>');
        setTimeout(next, 1900);
      } else {
        lis.forEach(function (li) { li.classList.remove('done', 'cur', 'wait'); });
        i = -1; caseNo++;
        set(id() + ' · loading');
        setTimeout(next, 700);
      }
    }
    set(id() + ' · loading');
    setTimeout(next, 700);
  });

  /* ---------- counters ---------- */
  safe(function () {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length || !motion || !('IntersectionObserver' in window)) return;
    nums.forEach(function (b) { b.textContent = (b.getAttribute('data-prefix') || '') + '0'; });
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var b = en.target, to = +b.getAttribute('data-count'), pre = b.getAttribute('data-prefix') || '', t0 = performance.now();
        (function fr(now) {
          var p = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - p, 3);
          b.textContent = pre + Math.round(to * e);
          if (p < 1) requestAnimationFrame(fr);
        })(t0);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (b) { io.observe(b); });
  });
})();
