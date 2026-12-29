// Perspective terrain sampled once per pointer movement, with a separate route layer.
function landscape() {
  const canvas = document.querySelector("#land"),
    hero = canvas.parentElement;
  const c = canvas.getContext("2d"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    raf = 0;
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      d = Math.min(devicePixelRatio, 2);
    if (!w || !h) return;
    if (
      canvas.width !== Math.floor(w * d) ||
      canvas.height !== Math.floor(h * d)
    ) {
      canvas.width = w * d;
      canvas.height = h * d;
    }
    c.resetTransform();
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.shadowBlur = 0;
    c.lineWidth = 1;
    c.lineCap = "butt";
    c.beginPath();
    c.scale((w * d) / 800, (h * d) / 500);
    let seed = 177;
    function rand() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    for (let i = 0; i < 535; i++) {
      const a = rand() * 800,
        b = rand() * 490,
        r = rand() ** 5;
      c.fillStyle = `rgba(123,190,255,${0.2 + 0.7 * r})`;
      c.beginPath();
      c.arc(a + x * r * 16, b + y * r * 16, 0.35 + r, 0, 7);
      c.fill();
      if (r > 0.962) {
        c.fillRect(a + x * r * 16 - 4, b + y * r * 16, 8, 0.6);
        c.fillRect(a + x * r * 16, b + y * r * 16 - 4, 0.6, 8);
      }
    }
    function hill(v, s) {
      return Math.exp((-v * v) / s / s);
    }
    function point(i, j) {
      const z = j / 92,
        a = 400 + (i - 80) * (6.7 + z * 3.5) + x * 12 * z;
      const b =
        268 +
        z * z * 292 -
        170 * hill(a - 610 - x * 12, 122) * hill(z - 0.27, 0.32) -
        85 * hill(a - 310, 110) * hill(z - 0.43, 0.23) -
        103 * hill(a - 820, 130) * hill(z - 0.75, 0.31) -
        70 * hill(a - 80, 140) * hill(z - 0.77, 0.28) +
        12 * Math.sin(a * 0.018 + z * 8 + y * 0.3) +
        y * z * 12;
      return [a, b];
    }
    let prev = [];
    for (let j = 0; j <= 92; j++) {
      const row = [];
      c.beginPath();
      for (let i = 0; i <= 160; i++) {
        const p = point(i, j);
        row.push(p);
        if (i) c.lineTo(...p);
        else c.moveTo(...p);
      }
      c.lineTo(1200, 600);
      c.lineTo(-500, 600);
      c.closePath();
      c.fillStyle = "#081329";
      c.fill();
      const fade = 0.12 + 0.62 * Math.sin((Math.PI * j) / 99);
      c.lineWidth = 0.76;
      c.strokeStyle = `rgba(40,119,255,${fade * 0.8})`;
      c.stroke();
      c.beginPath();
      row.forEach((p, i) => {
        if (j) {
          c.moveTo(...prev[i]);
          c.lineTo(...p);
        }
      });
      c.strokeStyle = `rgba(64,146,255,${fade * 0.64})`;
      c.stroke();
      row.forEach(([a, b], i) => {
        if (i % 2 || j % 2) return;
        c.fillStyle = `rgba(90,191,255,${fade * (0.6 + rand())})`;
        c.fillRect(a - 0.8, b - 0.8, 1.6, 1.6);
      });
      prev = row;
    }
    c.save();
    c.translate(x * 6, y * 5);
    const path = new Path2D(
      "M 36 492 C 124 430 162 425 275 404 S 560 361 452 319 S 194 286 300 236 S 623 237 610 126",
    );
    c.lineCap = "round";
    for (const [width, color] of [
      [23, "#205cff33"],
      [10, "#228bff88"],
      [5, "#40caff"],
      [2.6, "#e3fbff"],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.shadowBlur = 16;
      c.shadowColor = "#167aff";
      c.stroke(path);
    }
    for (const [a, b] of [
      [275, 404],
      [452, 319],
      [300, 236],
      [610, 126],
    ]) {
      for (const [r, color] of [
        [23, "#2dbaff44"],
        [14, "#5deaff"],
        [11, "#093770"],
        [7, "white"],
      ]) {
        c.beginPath();
        c.arc(a, b, r, 0, 7);
        c.fillStyle = color;
        c.fill();
      }
    }
    c.strokeStyle = "#bcf7ff";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(610, 122);
    c.lineTo(610, 54);
    c.stroke();
    c.fillStyle = "#55dfff";
    c.fill(
      new Path2D(
        "M611 55 C628 42 640 65 661 51 L661 83 C643 96 631 73 611 86Z",
      ),
    );
    c.restore();
  }
  function tick() {
    x += (tx - x) * 0.18;
    y += (ty - y) * 0.18;
    draw();
    raf =
      Math.abs(tx - x) + Math.abs(ty - y) > 0.02
        ? requestAnimationFrame(tick)
        : 0;
  }
  hero.onpointermove = (e) => {
    if (reduced.matches || e.pointerType === "touch") return;
    const r = hero.getBoundingClientRect();
    tx = (2 * (e.clientX - r.left)) / r.width - 1;
    ty = (2 * (e.clientY - r.top)) / r.height - 1;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  hero.onpointerleave = () => {
    tx = ty = 0;
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  draw();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(raf);
  };
}
