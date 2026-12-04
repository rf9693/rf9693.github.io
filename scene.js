/*
  3D hero scene — wireframe high-voltage tower, drawn with a real
  perspective projection on a 2D canvas. No dependencies, ~7 KB.
  Pauses offscreen, respects prefers-reduced-motion.
*/
(() => {
  const canvas = document.querySelector("[data-scene]");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const MINT = "47, 211, 138";
  const MINT_HOT = "176, 255, 214";

  /* ---------------- geometry ---------------- */

  const TOWER_H = 640;
  const HALF_BASE = 132;
  const HALF_TOP = 26;
  const LEVELS = [0, 104, 208, 312, 408, 486, 548, 596, TOWER_H];

  const halfAt = (y) => HALF_TOP + (1 - y / TOWER_H) * (HALF_BASE - HALF_TOP);

  const segs = [];
  const addSeg = (a, b, weight) => segs.push({ a, b, w: weight });

  const rings = LEVELS.map((y) => {
    const h = halfAt(y);
    return [
      [-h, y, -h],
      [h, y, -h],
      [h, y, h],
      [-h, y, h],
    ];
  });

  for (let l = 1; l < LEVELS.length; l += 1) {
    for (let i = 0; i < 4; i += 1) {
      const j = (i + 1) % 4;
      addSeg(rings[l - 1][i], rings[l][i], 0.75);
      addSeg(rings[l][i], rings[l][j], l === LEVELS.length - 1 ? 1 : 0.4);
      addSeg(rings[l - 1][i], rings[l][j], 0.26);
      addSeg(rings[l - 1][j], rings[l][i], 0.26);
    }
  }

  const armTips = [];
  [486, 548].forEach((y, k) => {
    const reach = 128 + k * 36;
    const tipY = y + 14;
    for (const dir of [-1, 1]) {
      addSeg([dir * halfAt(y), y, 0], [dir * reach, tipY, 0], 1);
      addSeg([dir * halfAt(y - 30), y - 30, 0], [dir * reach, tipY, 0], 0.45);
      addSeg([dir * halfAt(y + 30), y + 30, 0], [dir * reach, tipY, 0], 0.45);
      addSeg([dir * reach, tipY, 0], [dir * reach, tipY - 46, 0], 0.8);
      addSeg([dir * reach, tipY - 46, 0], [dir * reach, tipY - 60, 0], 1);
      armTips.push([dir * reach, tipY - 60, 0]);
    }
  });

  const dust = Array.from({ length: 64 }, () => ({
    p: [
      (Math.random() - 0.5) * 900,
      Math.random() * TOWER_H * 1.1,
      (Math.random() - 0.5) * 900,
    ],
    v: 6 + Math.random() * 16,
    r: 0.6 + Math.random() * 1.4,
  }));

  /* ---------------- projection ---------------- */

  const cam = { y: TOWER_H * 0.44, z: 1500 };
  let W = 1;
  let HT = 1;
  let focal = 1000;
  let dpr = 1;

  const project = (p, ang, tilt) => {
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const x = p[0] * cosA - p[2] * sinA;
    let z = p[0] * sinA + p[2] * cosA;

    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const y = p[1] * cosT - z * sinT;
    z = p[1] * sinT + z * cosT;

    const zc = z + cam.z;
    if (zc < 60) return null;
    const s = focal / zc;
    return {
      x: W * 0.48 + x * s,
      y: HT * 0.54 - (y - cam.y) * s,
      s,
      z: zc,
    };
  };

  const fog = (zc) => {
    const k = 1 - (zc - (cam.z - 420)) / 840;
    return Math.max(0.12, Math.min(1, k));
  };

  /* ---------------- lightning ---------------- */

  let bolt = null;
  let nextBoltAt = 1800;

  const makeBolt = () => {
    const start = armTips[Math.floor(Math.random() * armTips.length)] || [0, TOWER_H, 0];
    const end = [
      start[0] + (Math.random() - 0.5) * 260,
      0,
      (Math.random() - 0.5) * 220,
    ];
    const points = [start];
    const steps = 18;
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const spread = (1 - Math.abs(t - 0.5) * 2) * 52 + 6;
      points.push([
        start[0] + (end[0] - start[0]) * t + (Math.random() - 0.5) * spread,
        start[1] + (end[1] - start[1]) * t + (Math.random() - 0.5) * spread * 0.35,
        start[2] + (end[2] - start[2]) * t + (Math.random() - 0.5) * spread,
      ]);
    }
    points.push(end);
    return { points, life: 0 };
  };

  /* ---------------- render ---------------- */

  const startedAt = performance.now();
  let angle = -0.35;
  let tilt = -0.04;
  let targetX = 0;
  let targetY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let reveal = 0;
  let settled = false;
  let last = 0;
  let elapsed = 0;

  const draw = () => {
    // wall-clock reveal so throttled/background tabs still finish the build-in
    reveal = settled ? 1 : Math.min(1, (performance.now() - startedAt) / 1200);
    ctx.clearRect(0, 0, W, HT);

    const a = angle + pointerX * 0.22;
    const t = tilt + pointerY * 0.05;
    const top = project([0, TOWER_H + 30, 0], a, t);

    if (top) {
      const glow = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, HT * 0.62);
      glow.addColorStop(0, `rgba(${MINT}, 0.22)`);
      glow.addColorStop(0.45, `rgba(${MINT}, 0.05)`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, HT);
    }

    ctx.lineCap = "round";

    // soft floor glow that anchors the tower
    const base = project([0, 0, 0], a, t);
    if (base) {
      const rx = 320 * base.s;
      const ry = Math.max(18, 54 * base.s);
      const pool = ctx.createRadialGradient(base.x, base.y, 0, base.x, base.y, rx);
      pool.addColorStop(0, `rgba(${MINT}, ${(0.12 * reveal).toFixed(3)})`);
      pool.addColorStop(0.55, `rgba(${MINT}, ${(0.04 * reveal).toFixed(3)})`);
      pool.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.translate(base.x, base.y);
      ctx.scale(1, ry / rx);
      ctx.translate(-base.x, -base.y);
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(base.x, base.y, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // tower
    for (const seg of segs) {
      const a1 = project(seg.a, a, t);
      const a2 = project(seg.b, a, t);
      if (!a1 || !a2) continue;
      const k = fog((a1.z + a2.z) * 0.5) * seg.w * 0.9 * reveal;
      if (k < 0.01) continue;
      ctx.strokeStyle = `rgba(${MINT}, ${k.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, seg.w * a1.s * 1.35);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();
    }

    // dust
    for (const d of dust) {
      const p = project(d.p, a, t);
      if (!p) continue;
      const k = fog(p.z) * 0.32 * reveal;
      ctx.fillStyle = `rgba(${MINT_HOT}, ${k.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, d.r * p.s * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // lightning
    if (bolt) {
      const life = bolt.life;
      const fade = life < 0.12 ? life / 0.12 : Math.max(0, 1 - (life - 0.12) / 0.5);
      ctx.globalCompositeOperation = "lighter";
      for (const pass of [
        { width: 9, alpha: 0.07 },
        { width: 3.4, alpha: 0.22 },
        { width: 1.3, alpha: 0.75 },
      ]) {
        ctx.strokeStyle = `rgba(${MINT_HOT}, ${(pass.alpha * fade).toFixed(3)})`;
        ctx.lineWidth = pass.width;
        ctx.beginPath();
        bolt.points.forEach((point, i) => {
          const p = project(point, a, t);
          if (!p) return;
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }
  };

  const step = (now) => {
    const dt = Math.min(48, now - (last || now));
    last = now;
    elapsed += dt;

    pointerX += (targetX - pointerX) * 0.06;
    pointerY += (targetY - pointerY) * 0.06;

    if (!reduceMotion) {
      angle += dt * 0.00013;
      for (const d of dust) {
        d.p[1] += d.v * dt * 0.001;
        if (d.p[1] > TOWER_H * 1.15) d.p[1] = 0;
      }
    }

    if (bolt) {
      bolt.life += dt / 1000;
      if (bolt.life > 0.72) bolt = null;
    } else if (elapsed > nextBoltAt) {
      bolt = makeBolt();
      nextBoltAt = elapsed + 2600 + Math.random() * 3800;
    }

    draw();
    if (!reduceMotion) frame = requestAnimationFrame(step);
  };

  let frame = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    HT = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(HT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    focal = HT * 1.75;
    draw();
  };

  resize();
  window.setTimeout(() => {
    settled = true;
    draw();
  }, 1300);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("load", resize);

  // layout can settle after the first paint (fonts, images, svh) — keep in sync
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);
  } else {
    requestAnimationFrame(() => resize());
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true },
  );

  // scroll adds spin
  let lastScroll = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const delta = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      angle += delta * 0.0012;
      draw();
    },
    { passive: true },
  );

  if (reduceMotion) {
    reveal = 1;
    draw();
    return;
  }

  // pause when hero is out of view
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible && !frame) {
          last = 0;
          frame = requestAnimationFrame(step);
        } else if (!visible && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { threshold: 0 },
    );
    observer.observe(canvas);
  } else {
    frame = requestAnimationFrame(step);
  }
})();
