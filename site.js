(function () {
  'use strict';

  // Mobile navigation toggle
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Contact address is assembled at runtime so it is not published as plain HTML text.
  var user = 'TriageAiLLC';
  var domain = 'outlook.com';
  var address = user + '@' + domain;
  document.querySelectorAll('[data-contact]').forEach(function (el) {
    var subject = el.getAttribute('data-subject');
    el.setAttribute('href', 'mailto:' + address + (subject ? '?subject=' + encodeURIComponent(subject) : ''));
    if (el.hasAttribute('data-show')) el.textContent = address;
  });

  // Decorative circuit background: static when reduced motion is requested, paused when hidden.
  var canvas = document.getElementById('circuit-bg');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, nodes = [], segs = [], particles = [], raf = 0, resizeTimer = 0;

  function build() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    nodes = []; segs = []; particles = [];
    var step = W < 600 ? 90 : 65;
    var cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        if (Math.random() < 0.42) nodes.push({ x: c * step + (Math.random() - 0.5) * 16, y: r * step + (Math.random() - 0.5) * 16 });
      }
    }
    for (var i = 0; i < nodes.length; i++) {
      for (var j = i + 1; j < nodes.length; j++) {
        if (Math.hypot(nodes[j].x - nodes[i].x, nodes[j].y - nodes[i].y) < step * 2 && Math.random() < 0.35) {
          segs.push({ a: nodes[i], b: nodes[j], mx: nodes[j].x, my: nodes[i].y });
        }
      }
    }
    var count = Math.min(segs.length, W < 600 ? 30 : 70);
    for (var k = 0; k < count; k++) {
      particles.push({ seg: segs[Math.floor(Math.random() * segs.length)], t: Math.random(), speed: (0.001 + Math.random() * 0.0018) * (Math.random() < 0.5 ? 1 : -1) });
    }
  }

  function point(s, t) {
    var l1 = Math.hypot(s.mx - s.a.x, s.my - s.a.y);
    var l2 = Math.hypot(s.b.x - s.mx, s.b.y - s.my);
    var d = t * ((l1 + l2) || 1);
    if (d <= l1) { var u = l1 ? d / l1 : 0; return { x: s.a.x + (s.mx - s.a.x) * u, y: s.a.y + (s.my - s.a.y) * u }; }
    var v = l2 ? (d - l1) / l2 : 0;
    return { x: s.mx + (s.b.x - s.mx) * v, y: s.my + (s.b.y - s.my) * v };
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(22,215,197,0.08)';
    segs.forEach(function (s) {
      ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.mx, s.my); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(22,215,197,0.25)';
    nodes.forEach(function (n) { ctx.beginPath(); ctx.arc(n.x, n.y, 1.8, 0, Math.PI * 2); ctx.fill(); });
    if (reduce) return;
    particles.forEach(function (p) {
      p.t += p.speed;
      if (p.t > 1) p.t = 0;
      if (p.t < 0) p.t = 1;
      var pt = point(p.seg, p.t);
      var g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, 8);
      g.addColorStop(0, 'rgba(22,215,197,0.9)');
      g.addColorStop(0.4, 'rgba(22,215,197,0.3)');
      g.addColorStop(1, 'rgba(22,215,197,0)');
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 8, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
    });
    raf = requestAnimationFrame(draw);
  }

  function start() { cancelAnimationFrame(raf); build(); draw(); }
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(start, 200); });
  document.addEventListener('visibilitychange', function () {
    if (reduce) return;
    if (document.hidden) cancelAnimationFrame(raf); else draw();
  });
  start();
})();
