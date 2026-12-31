const quiet = matchMedia("(prefers-reduced-motion: reduce)");
const fields = [
  "AI & Machine Learning",
  "Development",
  "Data & Analytics",
  "Cloud & DevOps",
  "Cybersecurity",
  "UI/UX Design",
  "Software Testing",
  "Hardware & IoT",
  "Web3",
];
const order = [0, 5, 4, 8, 6, 7, 3, 2, 1];
let position = 0,
  autoplay = !quiet.matches;
function landscape() {
  const sky = $("#land"),
    hero = sky.parentElement,
    ctx = sky.getContext("2d"),
    orbit = $(".orbit"),
    deck = $("#deck");
  const wrap = (i) => ((i % order.length) + order.length) % order.length;
  const slides = order.map((g, i) => {
    const e = document.createElement("a");
    e.href = "#tracks";
    e.className = "slide";
    e.draggable = false;
    e.style.cssText = `--accent:${colors[g]};--ix:${(g % 3) * 50}%;--iy:${Math.floor(g / 3) * 50}%`;
    e.innerHTML = `<div class="art"></div><div class="caption"><strong>${fields[g]}</strong><span>${tracks.filter((t) => t.group === groups[g]).length} tracks</span><i>${icon("arrow-up-right", 18)}</i></div>`;
    e.onclick = (event) => {
      if (dragged && event.detail) {
        event.preventDefault();
        return;
      }
      if (i !== position) {
        event.preventDefault();
        centerOn(i);
        return;
      }
      filter = groups[g];
      term = "";
      position = i;
      if (location.hash === "#tracks") {
        results();
        $(".search input").value = "";
        $("#tracks").scrollIntoView();
      }
    };
    deck.append(e);
    return e;
  });
  const steps = $("#steps");
  steps.innerHTML = order
    .map((g) => `<button aria-label="Show ${fields[g]}"></button>`)
    .join("");
  const control = $("#auto");
  // Keep an unbounded coordinate in card widths. Only the rendered indices wrap.
  // This way, a swipe crossing the last field never reverses through the deck.
  const N = slides.length;
  const relative = (v) => wrap(v + N / 2) - N / 2;
  const glideSeconds = 5.4,
    resumeDelay = 2800;
  let cursor = position,
    target = null,
    velocity = 0,
    last = 0,
    frame = 0,
    wake = 0,
    autoplayAt = 0,
    visible = true,
    grabbed = null,
    dragged = false,
    width = slides[0].offsetWidth,
    px = 0,
    py = 0,
    raf = 0,
    highlighted = -1,
    phase = 0,
    destroyed = false;
  function paint() {
    const center = wrap(Math.round(cursor));
    slides.forEach((s, i) => {
      const v = relative(i - cursor),
        a = Math.abs(v);
      if (a >= 3.85) {
        s.style.opacity = 0;
        s.style.pointerEvents = "none";
      } else {
        // A continuous arc with a flat tangent at its highest point.
        const x = width * (1.054 * v - 0.016 * v * v * v);
        const y = width * 0.126 * (Math.sqrt(0.09 + a * a) - 0.3);
        const scale = 1 - 0.087 * (Math.sqrt(0.04 + a * a) - 0.2);
        s.style.transform = `translate3d(${x}px,${y}px,0) rotateY(${-v * 9}deg) rotateZ(${v * 5.6}deg) scale(${scale})`;
        s.style.opacity = Math.min(
          1,
          Math.max(0, 1 - 0.17 * Math.max(0, a - 1)),
          (3.85 - a) * 1.6,
        );
        s.style.zIndex = 10 - Math.round(a);
        s.style.pointerEvents = a > 3.45 ? "none" : "auto";
      }
    });
    if (center === highlighted) return;
    highlighted = position = center;
    slides.forEach((s, i) => {
      const front = i === center;
      s.tabIndex = front ? 0 : -1;
      s.classList.toggle("front", front);
      s.setAttribute(
        "aria-label",
        (front ? "Open " : "Center ") + fields[order[i]],
      );
      steps.children[i].setAttribute("aria-pressed", front);
    });
  }
  function syncPlay() {
    control.innerHTML = icon(autoplay ? "pause" : "play", 15);
    control.setAttribute(
      "aria-label",
      autoplay ? "Pause animation" : "Play animation",
    );
    hero.classList.toggle("still", !autoplay);
  }
  function queue() {
    if (!destroyed && !frame && visible && !document.hidden && !grabbed)
      frame = requestAnimationFrame(animate);
  }
  function animate(now) {
    frame = 0;
    const dt = last ? Math.min(0.064, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    if (!visible || document.hidden || grabbed || destroyed) return;
    if (target !== null) {
      // Exact critically damped spring. Preserve the release velocity rather
      // than restarting a CSS transition from a stationary card.
      const omega = 12,
        delta = cursor - target,
        decay = Math.exp(-omega * dt);
      const b = velocity + omega * delta;
      cursor = target + (delta + b * dt) * decay;
      velocity = (velocity - omega * b * dt) * decay;
      if (
        quiet.matches ||
        (Math.abs(cursor - target) < 0.001 && Math.abs(velocity) < 0.015)
      ) {
        cursor = target;
        target = null;
        velocity = 0;
      }
    } else {
      if (!autoplay) return;
      if (
        now < autoplayAt ||
        document.querySelector("dialog[open]") ||
        (deck.matches(":focus-within") && deck.querySelector(":focus-visible"))
      ) {
        last = 0;
        clearTimeout(wake);
        wake = setTimeout(queue, Math.max(150, autoplayAt - now));
        return;
      }
      // Slow down near the center so titles remain easy to read and click.
      const before = phase;
      phase += dt / glideSeconds;
      cursor +=
        phase -
        before -
        (0.94 *
          (Math.sin(phase * 2 * Math.PI) - Math.sin(before * 2 * Math.PI))) /
          (2 * Math.PI);
    }
    paint();
    queue();
  }
  function settle(destination, speed = 0) {
    target = destination;
    velocity = speed;
    phase = 0;
    autoplayAt = performance.now() + resumeDelay;
    last = 0;
    clearTimeout(wake);
    if (quiet.matches) {
      cursor = target;
      target = null;
      paint();
    }
    queue();
  }
  function centerOn(i) {
    settle(Math.round(cursor + relative(i - cursor)));
  }
  function advance(direction) {
    settle((target ?? Math.round(cursor)) + direction);
  }
  function setAuto(value) {
    autoplay = value;
    syncPlay();
    if (!value) settle(target ?? Math.round(cursor));
    else {
      autoplayAt = 0;
      last = 0;
      queue();
    }
  }
  function motionPreference() {
    setAuto(!quiet.matches);
  }
  quiet.addEventListener("change", motionPreference);
  $("#prevSlide").onclick = () => advance(-1);
  $("#nextSlide").onclick = () => advance(1);
  control.onclick = () => setAuto(!autoplay);
  Array.from(steps.children).forEach((b, i) => (b.onclick = () => centerOn(i)));
  hero.onkeydown = (e) => {
    if (
      !["ArrowLeft", "ArrowRight"].includes(e.key) ||
      e.target.matches("input") ||
      grabbed
    )
      return;
    e.preventDefault();
    advance(e.key === "ArrowRight" ? 1 : -1);
    if (deck.contains(e.target))
      slides[wrap(target ?? Math.round(cursor))].focus({ preventScroll: true });
  };
  orbit.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || grabbed) return;
    dragged = false;
    grabbed = {
      id: e.pointerId,
      x: e.clientX,
      base: cursor,
      at: e.timeStamp,
      oldX: e.clientX,
    };
    target = null;
    velocity = 0;
    // Capture on the original link so a stationary tap still activates it.
    e.target.setPointerCapture(e.pointerId);
  };
  orbit.onpointermove = (e) => {
    if (!grabbed || e.pointerId !== grabbed.id) return;
    const dx = e.clientX - grabbed.x;
    if (!dragged && Math.abs(dx) < 6) return;
    dragged = true;
    orbit.classList.add("dragging");
    const dt = Math.max(5, e.timeStamp - grabbed.at);
    const speed = ((grabbed.oldX - e.clientX) * 1000) / (dt * width);
    velocity = 0.54 * velocity + 0.46 * Math.max(-8, Math.min(8, speed));
    grabbed.at = e.timeStamp;
    grabbed.oldX = e.clientX;
    cursor = grabbed.base - dx / width;
    paint();
  };
  function release(e) {
    if (!grabbed || e.pointerId !== grabbed.id) return;
    const { base, at } = grabbed;
    grabbed = null;
    orbit.classList.remove("dragging");
    const speed =
      e.type === "pointerup"
        ? velocity * Math.exp(-Math.max(0, e.timeStamp - at) / 80)
        : 0;
    const distance = cursor - base;
    const momentum = quiet.matches
      ? 0
      : Math.min(0.86, Math.max(-0.86, speed * 0.145));
    let destination = Math.round(cursor + momentum);
    if (
      dragged &&
      Math.abs(distance) > 0.22 &&
      destination === Math.round(base) &&
      e.type === "pointerup"
    )
      destination += Math.sign(distance);
    settle(destination, speed);
  }
  orbit.onpointerup =
    orbit.onpointercancel =
    orbit.onlostpointercapture =
      release;
  function visibility() {
    last = 0;
    queue();
  }
  document.addEventListener("visibilitychange", visibility);
  queue();

  function draw() {
    const d = Math.min(devicePixelRatio, 1.65),
      w = hero.clientWidth,
      h = hero.clientHeight;
    sky.width = w * d;
    sky.height = h * d;
    ctx.scale(d, d);
    let seed = 73;
    const r = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < w * 0.59; i++) {
      const x = r() * w,
        y = r() * h,
        radius = r() ** 5;
      ctx.fillStyle = `rgba(185,194,255,${0.14 + radius * 0.67})`;
      ctx.beginPath();
      ctx.arc(x, y, 0.5 + radius * 0.8, 0, 7);
      ctx.fill();
      if (radius > 0.95) {
        ctx.fillRect(x - 4, y - 0.4, 8, 0.8);
        ctx.fillRect(x - 0.4, y - 4, 0.8, 8);
      }
    }
    for (const side of [0, 1]) {
      ctx.save();
      if (side) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      const grad = ctx.createLinearGradient(0, 0, w * 0.51, 0);
      grad.addColorStop(0, side ? "#f146ff" : "#2175ff");
      grad.addColorStop(0.45, side ? "#a458ff" : "#7466ff");
      grad.addColorStop(1, "transparent");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 0.85;
      for (let i = 0; i < 85; i++) {
        const a = i / 85;
        ctx.beginPath();
        ctx.moveTo(-60, h * (0.24 + 0.32 * a + 0.05 * side));
        ctx.bezierCurveTo(
          w * 0.12,
          h * (0.54 - 0.23 * a),
          w * 0.15,
          h * (0.37 + 0.43 * a),
          w * 0.56,
          h * (0.55 + 0.08 * a),
        );
        ctx.globalAlpha = 0.055 + 0.38 * Math.pow(Math.sin(a * 3.14), 14);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  hero.onpointermove = (e) => {
    if (quiet.matches || e.pointerType === "touch" || raf) return;
    px = e.clientX / innerWidth - 0.5;
    py =
      (e.clientY - hero.getBoundingClientRect().top) / hero.offsetHeight - 0.5;
    raf = requestAnimationFrame(() => {
      sky.style.transform = `scale(1.05) translate(${px * 28}px,${py * 20}px)`;
      hero.style.setProperty("--shine", 50 + px * 80 + "%");
      raf = 0;
    });
  };
  const ro = new ResizeObserver(() => {
    width = slides[0].offsetWidth;
    draw();
    paint();
  });
  ro.observe(hero);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visibility();
  });
  io.observe(orbit);
  draw();
  paint();
  syncPlay();
  return () => {
    ro.disconnect();
    io.disconnect();
    destroyed = true;
    cancelAnimationFrame(frame);
    clearTimeout(wake);
    document.removeEventListener("visibilitychange", visibility);
    quiet.removeEventListener("change", motionPreference);
    cancelAnimationFrame(raf);
  };
}
function setupCatalog() {
  $(".head").insertAdjacentHTML(
    "beforeend",
    `<button data-tool="compare" class="btn compareOpen">${icon("git-compare-arrows", 17)} Compare</button>`,
  );
  $("#tracks").addEventListener("pointermove", (e) => {
    const card = e.target.closest("article");
    if (!card || quiet.matches || e.pointerType === "touch") return;
    const rect = card.getBoundingClientRect(),
      x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    card.style.setProperty(
      "--tilt",
      `perspective(850px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 10}deg) translateY(-4px)`,
    );
    card.style.setProperty("--x", 100 * x + "%");
    card.style.setProperty("--y", 100 * y + "%");
  });
}
function celebrate() {
  if (quiet.matches) return;
  for (let i = 0; i < 44; i++) {
    const el = document.createElement("i");
    el.className = "confetti";
    el.style.background = colors[i % 9];
    document.body.append(el);
    el.animate(
      [
        { transform: "translate(0,0)" },
        {
          transform: `translate(${Math.random() * 80 - 40}vw,-${Math.random() * 45}vh) rotate(270deg)`,
          offset: 0.4,
        },
        {
          transform: `translate(${Math.random() * 80 - 40}vw,48vh) rotate(650deg)`,
          opacity: 0,
        },
      ],
      { duration: 1050 + Math.random() * 650, easing: "ease-out" },
    ).onfinish = () => el.remove();
  }
}
