/* Triage hero: live circuitry background + Everyday/Secure toggle.
   Self-hosted, no external requests, no telemetry.
   Secure mode stops the pulses: the background itself shows "no calls". */
(function () {
  'use strict';
  var hero = document.getElementById('hero');
  if (!hero) return;

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- Everyday / Secure toggle + trust meter ---- */
  var btnEveryday = document.getElementById('hero-everyday');
  var btnSecure = document.getElementById('hero-secure');
  var btnApprove = document.getElementById('hero-approve');
  var net = document.getElementById('hero-net');
  var netSub = document.getElementById('hero-net-sub');
  var trustEl = document.getElementById('hero-trust');
  var trustFill = document.getElementById('hero-trust-fill');
  var secure = false;
  var trust = 50;

  function setMode(isSecure) {
    secure = isSecure;
    hero.classList.toggle('secure', secure);
    if (btnEveryday) {
      btnEveryday.setAttribute('aria-pressed', secure ? 'false' : 'true');
      btnEveryday.className = 'btn ' + (secure ? 'btn-g' : 'btn-p');
    }
    if (btnSecure) {
      btnSecure.setAttribute('aria-pressed', secure ? 'true' : 'false');
      btnSecure.className = 'btn ' + (secure ? 'btn-p' : 'btn-g');
    }
    if (net) net.textContent = secure ? 'NONE' : 'IMAP';
    if (netSub) netSub.textContent = secure
      ? 'no calls. at all.'
      : 'device \u2192 your server';
    drawStatic();
  }
  if (btnEveryday) btnEveryday.addEventListener('click', function () { setMode(false); });
  if (btnSecure) btnSecure.addEventListener('click', function () { setMode(true); });
  if (btnApprove) btnApprove.addEventListener('click', function () {
    trust = Math.min(100, trust + 9);
    if (trustEl) trustEl.textContent = trust + '%';
    if (trustFill) trustFill.style.width = trust + '%';
  });

  /* ---- Live circuitry canvas ---- */
  var canvas = document.getElementById('hero-circuit');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var W = 0, H = 0, traces = [], raf = 0, running = false, visible = true;

  function makeTrace() {
    var x = Math.random() * W, y = Math.random() * H;
    var pts = [[x, y]], horiz = Math.random() < 0.5;
    for (var i = 0; i < 5; i++) {
      var len = 40 + Math.random() * 120;
      var dir = Math.random() < 0.5 ? -1 : 1;
      if (horiz) x += len * dir; else y += len * dir;
      pts.push([x, y]);
      horiz = !horiz;
    }
    var segs = [], total = 0;
    for (var j = 1; j < pts.length; j++) {
      var l = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
      segs.push(l); total += l;
    }
    return { pts: pts, segs: segs, total: total || 1,
             t: Math.random(), speed: 0.002 + Math.random() * 0.005 };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = hero.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    traces = [];
    var count = W < 640 ? 16 : 28;
    for (var i = 0; i < count; i++) traces.push(makeTrace());
    drawStatic();
  }

  function drawTraces(withPulses) {
    var col = secure ? '255,180,84' : '46,230,200';
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(' + col + ',0.07)';
    ctx.lineWidth = 1;
    var x, y;
    for (x = 0; x < W; x += 44) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (y = 0; y < H; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    traces.forEach(function (tr) {
      ctx.strokeStyle = 'rgba(' + col + ',' + (secure ? 0.12 : 0.35) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      tr.pts.forEach(function (p, j) { if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
      ctx.stroke();
      ctx.fillStyle = 'rgba(' + col + ',' + (secure ? 0.25 : 0.7) + ')';
      tr.pts.forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.2, 0, Math.PI * 2); ctx.fill();
      });
      if (withPulses && !secure) {
        var d = tr.t * tr.total;
        for (var j = 1; j < tr.pts.length; j++) {
          if (d <= tr.segs[j - 1]) {
            var r = tr.segs[j - 1] ? d / tr.segs[j - 1] : 0;
            var px = tr.pts[j - 1][0] + (tr.pts[j][0] - tr.pts[j - 1][0]) * r;
            var py = tr.pts[j - 1][1] + (tr.pts[j][1] - tr.pts[j - 1][1]) * r;
            ctx.fillStyle = '#bffff2';
            ctx.shadowColor = '#2ee6c8';
            ctx.shadowBlur = 12;
            ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            break;
          }
          d -= tr.segs[j - 1];
        }
      }
    });
  }

  function drawStatic() { if (W && H) drawTraces(false); }

  function frame() {
    if (!running) return;
    traces.forEach(function (tr, i) {
      tr.t += tr.speed;
      if (tr.t > 1) traces[i] = makeTrace();
    });
    drawTraces(true);
    raf = requestAnimationFrame(frame);
  }

  function updateRunning() {
    var should = !reduce && visible && !document.hidden;
    if (should && !running) { running = true; raf = requestAnimationFrame(frame); }
    if (!should && running) { running = false; cancelAnimationFrame(raf); drawStatic(); }
  }

  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 200);
  });
  document.addEventListener('visibilitychange', updateRunning);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      updateRunning();
    }, { threshold: 0.05 }).observe(hero);
  }

  resize();
  updateRunning();
})();
