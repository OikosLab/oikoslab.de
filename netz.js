// The "neural map" of Jarvis as a quiet background: a core, strands to unnamed nodes and light that travels along them.
// Decoration only: no names, no data, no storage, no requests.
(() => {
  'use strict';
  const canvas = document.getElementById('netz');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const still = document.createElement('canvas');
  const sctx = still.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const CYAN = '63,216,255', ICE = '176,238,255', BLUE = '47,162,255', VIOLET = '155,125,255';
  const NODES = [
    [.48, .10, BLUE], [.20, .19, BLUE], [.76, .21, VIOLET], [.08, .37, BLUE], [.88, .38, BLUE], [.10, .58, BLUE],
    [.90, .58, BLUE], [.19, .76, BLUE], [.78, .75, BLUE], [.36, .88, BLUE], [.64, .91, BLUE], [.66, .06, VIOLET],
  ];

  let W = 0, H = 0, strands = [], web = [], lights = [], frame = 0, last = 0;

  // Seeded, so the map looks the same on every visit.
  function random(seed) {
    let a = seed;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const bezier = (s, t) => {
    const q = 1 - t;
    return [
      q * q * q * s[0] + 3 * q * q * t * s[2] + 3 * q * t * t * s[4] + t * t * t * s[6],
      q * q * q * s[1] + 3 * q * q * t * s[3] + 3 * q * t * t * s[5] + t * t * t * s[7],
    ];
  };

  function glow(g, x, y, radius, colour, alpha) {
    const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, `rgba(${colour},${alpha})`);
    gradient.addColorStop(1, `rgba(${colour},0)`);
    g.fillStyle = gradient;
    g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function build() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    for (const c of [canvas, still]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const R = random(4242);
    const hx = W / 2, hy = H * .46, unit = Math.max(.55, Math.min(1.3, Math.min(W / 1400, H / 850)));

    strands = [];
    for (const [nx, ny, colour] of NODES) {
      const ex = nx * W, ey = ny * H, dx = ex - hx, dy = ey - hy;
      for (let k = 0; k < 7; k++) {
        const bend = () => (R() - .5) * (k ? .55 : .3);
        const sx = hx + (R() - .5) * 150 * unit, sy = hy + (R() - .5) * 90 * unit;
        strands.push([
          sx, sy,
          sx + dx * .35 - dy * bend(), sy + dy * .35 + dx * bend(),
          sx + dx * .7 - dy * bend(), sy + dy * .7 + dx * bend(),
          ex, ey, colour, k === 0,
        ]);
      }
    }

    web = [];
    for (let i = 0; i < 110; i++) {
      const angle = R() * TAU, far = Math.pow(R(), .7);
      web.push([hx + Math.cos(angle) * far * 210 * unit, hy + Math.sin(angle) * far * 130 * unit]);
    }

    sctx.clearRect(0, 0, W, H);
    sctx.globalCompositeOperation = 'lighter';
    glow(sctx, hx, hy, 420 * unit, BLUE, .22);
    glow(sctx, hx, hy, 190 * unit, ICE, .12);

    for (let i = 0; i < 220; i++) {
      sctx.fillStyle = `rgba(${R() < .3 ? ICE : BLUE},${.08 + R() * .3})`;
      sctx.fillRect(R() * W, R() * H, 1.2, 1.2);
    }

    for (const s of strands) {
      sctx.strokeStyle = `rgba(${s[8]},${s[9] ? .34 : .11})`;
      sctx.lineWidth = s[9] ? 1.6 : .7;
      sctx.beginPath();
      sctx.moveTo(s[0], s[1]);
      sctx.bezierCurveTo(s[2], s[3], s[4], s[5], s[6], s[7]);
      sctx.stroke();
    }

    sctx.lineWidth = .6;
    sctx.strokeStyle = `rgba(${CYAN},.2)`;
    for (const [x, y] of web) {
      const near = web.map(p => [(p[0] - x) ** 2 + (p[1] - y) ** 2, p]).sort((a, b) => a[0] - b[0]).slice(1, 4);
      for (const [, p] of near) {
        sctx.beginPath();
        sctx.moveTo(x, y);
        sctx.lineTo(p[0], p[1]);
        sctx.stroke();
      }
      glow(sctx, x, y, 5 * unit, ICE, .55);
    }

    for (const [nx, ny, colour] of NODES) {
      const x = nx * W, y = ny * H, radius = 24 * unit;
      glow(sctx, x, y, radius * 3, colour, .3);
      sctx.strokeStyle = `rgba(${colour},.7)`;
      sctx.lineWidth = 1.5;
      sctx.beginPath();
      sctx.arc(x, y, radius, 0, TAU);
      sctx.stroke();
      sctx.strokeStyle = `rgba(${colour},.25)`;
      sctx.beginPath();
      sctx.arc(x, y, radius * .72, 0, TAU);
      sctx.stroke();
      glow(sctx, x, y, radius * .45, ICE, .7);
    }

    lights = [];
    for (let i = 0; i < 70; i++) {
      const strand = strands[(R() * strands.length) | 0];
      lights.push({ strand, at: R(), speed: .05 + R() * .11, back: R() < .5, size: (5 + R() * 6) * unit });
    }
  }

  function paint(seconds) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(still, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      light.at = (light.at + light.speed * seconds) % 1;
      const [x, y] = bezier(light.strand, light.back ? 1 - light.at : light.at);
      glow(ctx, x, y, light.size, ICE, .85 * Math.sin(Math.PI * light.at));
    }
  }

  // At most about 30 frames per second; the browser pauses the loop in a hidden tab.
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - last < 33) return;
    const seconds = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    paint(seconds);
  }

  function start() {
    cancelAnimationFrame(frame);
    last = 0;
    build();
    paint(0);
    if (!calm.matches) frame = requestAnimationFrame(loop);
  }

  let pending = 0, width = 0, height = 0;
  addEventListener('resize', () => {
    clearTimeout(pending);
    pending = setTimeout(() => {
      // A phone changes the height by a little when its address bar hides: not worth a rebuild.
      if (canvas.clientWidth === width && Math.abs(canvas.clientHeight - height) < 120) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      start();
    }, 150);
  });
  calm.addEventListener('change', start);
  width = canvas.clientWidth;
  height = canvas.clientHeight;
  start();
})();
