const COLORS = [
  "#ef4444", // red
  "#f43f5e", // rose
  "#10b981", // emerald
  "#f59e0b", // amber
  "#3b82f6", // blue
  "#a855f7", // purple
  "#ec4899", // pink
  "#22d3ee", // cyan
];

export function fireConfetti({ particleCount = 75, spread = 85 } = {}) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const originX = canvas.width * 0.5;
  const originY = canvas.height * 0.42;

  const particles = Array.from({ length: particleCount }, () => {
    const angle = (-Math.PI / 2) + ((Math.random() - 0.5) * (spread * Math.PI)) / 90;
    const velocity = 6 + Math.random() * 10;
    return {
      x: originX,
      y: originY,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - (2 + Math.random() * 3),
      size: 6 + Math.random() * 6,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.28,
      gravity: 0.24 + Math.random() * 0.08,
      drag: 0.985,
      opacity: 1,
      shape: Math.random() > 0.35 ? "rect" : "circle",
    };
  });

  let frameId;
  let tick = 0;
  const maxTicks = 135;

  const render = () => {
    tick += 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let alive = 0;
    for (const p of particles) {
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      if (tick > maxTicks * 0.55) {
        p.opacity = Math.max(0, p.opacity - 0.032);
      }

      if (p.opacity > 0 && p.y < canvas.height + 40) {
        alive += 1;
        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    if (alive > 0 && tick < maxTicks) {
      frameId = window.requestAnimationFrame(render);
    } else {
      window.cancelAnimationFrame(frameId);
      canvas.remove();
    }
  };

  frameId = window.requestAnimationFrame(render);
}
