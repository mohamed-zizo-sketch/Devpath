// DevPath's guide is drawn in layers so the visor, hands and body can move independently.
function pathGuide() {
  return `<svg class="pathGuide" viewBox="0 0 440 420" aria-hidden="true">
  <defs>
    <radialGradient id="shell" cx="38%" cy="22%" r="77%">
      <stop stop-color="white"/><stop offset=".38" stop-color="#f0f2ff"/><stop offset=".72" stop-color="#bcb4ff"/><stop offset=".91" stop-color="#7464dd"/><stop offset="1" stop-color="#c490ff"/>
    </radialGradient>
    <linearGradient id="rim" x2=".8" y2="1"><stop stop-color="#8ff5ff"/><stop offset=".3" stop-color="#fff"/><stop offset=".71" stop-color="#8d78ff"/><stop offset="1" stop-color="#ffc2ff"/></linearGradient>
    <linearGradient id="metal" x2=".1" y2="1"><stop stop-color="#9f84ff"/><stop offset=".27" stop-color="#453193"/><stop offset=".68" stop-color="#241359"/><stop offset="1" stop-color="#8856de"/></linearGradient>
    <radialGradient id="glass" cx="54%" cy="47%" r="66%"><stop stop-color="#0b123a"/><stop offset=".56" stop-color="#0d0b2c"/><stop offset=".84" stop-color="#232261"/><stop offset="1" stop-color="#397ad1"/></radialGradient>
    <linearGradient id="shine" x2=".75" y2=".75"><stop stop-color="#efffff" stop-opacity=".84"/><stop offset=".57" stop-color="#99caff" stop-opacity=".17"/><stop offset="1" stop-color="#9c81ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="mark" x2="1" y2=".6"><stop stop-color="#00c2fa"/><stop offset=".52" stop-color="#5244f8"/><stop offset="1" stop-color="#a432f8"/></linearGradient>
    <filter id="glow" x="-130%" y="-130%" width="360%" height="360%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <path id="mask" d="M113 165C113 106 141 92 218 92S329 108 329 165Q329 223 222 223T113 165Z"/>
    <g id="ear"><rect x="65" y="122" width="63" height="93" rx="30" fill="url(#metal)" stroke="#a779ff" stroke-width="3"/><rect x="61" y="130" width="40" height="77" rx="20" fill="url(#shell)" stroke="url(#rim)" stroke-width="3"/><rect x="65" y="146" width="9" height="40" rx="4.5" fill="#5365cc"/><rect x="65" y="150" width="6" height="31" rx="3" fill="#8cffff" filter="url(#glow)"/></g>
    <g id="glove"><path d="M-32 9Q-32-27-3-36Q18-43 30-22L35 4Q38 39 9 46Q-32 48-32 9" fill="url(#shell)" stroke="url(#rim)" stroke-width="3"/>
    <g fill="url(#shell)" stroke="#a19cee" stroke-width="1.4"><rect x="-33" y="-37" width="21" height="47" rx="10"/><rect x="-13" y="-45" width="22" height="54" rx="11"/><rect x="8" y="-39" width="22" height="48" rx="11"/><rect x="20" y="-9" width="21" height="38" rx="10" transform="rotate(32 31 11)"/></g></g>
  </defs>
  <g class="guideFloat">
    <g class="guideTilt">
    <g class="guideBody">
    <path d="M171 307Q183 394 218 397Q258 390 267 304" fill="url(#metal)" stroke="#bc87ff" stroke-width="3"/>
    <path d="M188 359Q220 378 252 359" stroke="#74faff" fill="none" stroke-width="6" filter="url(#glow)"/>
    <path d="M139 267C151 225 290 225 301 267Q285 362 221 362T139 267Z" fill="url(#shell)" stroke="url(#rim)" stroke-width="4"/>
    <path d="M150 265Q220 301 290 265" fill="none" stroke="#8881e0" stroke-width="3"/>
    <path d="M195 297h16l15 17-15 17h-16l15-17zm22 0h10l15 17-15 17h-10l15-17z" fill="url(#mark)"/>
    </g>
    <g class="guideHead">
    <path d="M217 62L204 18" stroke="url(#rim)" stroke-width="8" stroke-linecap="round"/>
    <circle cx="204" cy="19" r="11" fill="#8effff" stroke="#96f7ff" stroke-width="3" filter="url(#glow)"/>
    <circle cx="201" cy="16" r="5" fill="white"/>
    <use href="#ear"/><use href="#ear" transform="translate(440 0) scale(-1 1)"/>
    <path d="M86 157C86 73 135 46 218 46S354 72 354 157Q357 258 220 258T86 157Z" fill="url(#shell)" stroke="url(#rim)" stroke-width="4"/>
    <path d="M116 100Q145 52 226 56Q161 63 116 100" fill="white"/>
    <use href="#mask" stroke="url(#metal)" stroke-width="12" fill="url(#glass)"/>
    <use href="#mask" stroke="#060d2f" stroke-width="4" fill="url(#glass)"/>
    <path d="M123 149Q125 101 192 102H270Q177 114 125 178Z" fill="url(#shine)"/>
    <path d="M244 215Q308 211 317 181" fill="none" stroke="#b775ff" stroke-width="3" opacity=".54"/>
    <g class="guideFace">
    <g class="guideEyes" fill="#74fcff" filter="url(#glow)"><rect x="159" y="132" width="23" height="43" rx="12"/><rect x="262" y="132" width="23" height="43" rx="12"/></g>
    <path d="M207 175Q222 193 237 175" fill="none" stroke="#8cffff" stroke-linecap="round" stroke-width="6"/>
    <path d="M145 183h18m120 0h18" stroke-linecap="round" stroke="#d78bff" stroke-width="6" filter="url(#glow)"/>
    </g></g>
    <g class="mitten mittA"><use href="#glove"/></g>
    <g class="mitten mittB"><use href="#glove" transform="scale(-1 1)"/></g>
  </g></g></svg>`;
}

const accessSlides = [
  [
    "Find your path.",
    "Explore 32 free roadmaps across AI, development, design and more.",
  ],
  ["Make it real.", "Turn lessons into working projects for your portfolio."],
  [
    "Keep your place.",
    "Save checkpoints and resume your next lesson on any device.",
  ],
];
function accessScene() {
  return `<div class="sky">
    <a class="brand" href="#home"><img src="logo.svg" alt="">DevPath</a>
    <div class="space" aria-hidden="true">
      <div class="stardust"></div>
      <div class="orbitSystem">
        <div class="wideOrbit"></div><div class="wideOrbit outer"></div>
        <div class="planet"></div><div class="moon"></div>
        <div class="orbitTile code">${icon("code-xml", 33)}</div>
        <div class="orbitTile data">${icon("database", 27)}</div>
        <div class="orbitTile branch">${icon("git-branch", 27)}</div>
        ${pathGuide()}
        <div class="launchRing"></div>
      </div>
      <div class="meteor"></div>
    </div>
    <div class="sceneCopy">
      <div class="slideText"></div>
      <div class="skyControls">${accessSlides.map(([t], i) => `<button type="button" data-slide="${i}" aria-label="${t}"></button>`).join("")}</div>
    </div>
    <button type="button" class="skyPause"></button>
  </div>`;
}

function animateAccess(scene) {
  let raf,
    interval,
    index = 0;
  const sky = scene.querySelector(".sky"),
    dust = sky.querySelector(".stardust");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pause = sky.querySelector(".skyPause"),
    slides = sky.querySelectorAll("[data-slide]");
  const controller = new AbortController(),
    options = { signal: controller.signal };
  let stopped = motion.matches || sessionPaused;
  let seed = 104;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  dust.innerHTML = Array.from(
    { length: 118 },
    (_, i) =>
      `<i style="left:${random() * 100}%;top:${random() * 100}%;--size:${i % 17 ? random() * 2 + 0.8 : 9}px;--delay:-${random() * 5}s;opacity:${0.2 + random() * 0.76}"></i>`,
  ).join("");
  const display = (i) => {
    index = i;
    const [title, desc] = accessSlides[i];
    sky.querySelector(".slideText").innerHTML =
      `<h3>${title}</h3><p>${desc}</p>`;
    slides.forEach((b, n) => b.setAttribute("aria-pressed", i === n));
    sky.dataset.frame = i;
  };
  const cycle = () => {
    clearInterval(interval);
    if (
      !stopped &&
      !document.hidden &&
      sky.querySelector(".sceneCopy").offsetHeight
    )
      interval = setInterval(() => display((index + 1) % slides.length), 7500);
  };
  const play = () => {
    sky.classList.toggle("still", stopped);
    pause.setAttribute(
      "aria-label",
      stopped ? "Play animation" : "Pause animation",
    );
    pause.innerHTML = icon(stopped ? "play" : "pause", 17);
    cycle();
  };
  display(0);
  play();
  pause.onclick = () => {
    sessionPaused = stopped = !stopped;
    play();
  };
  slides.forEach(
    (b, i) =>
      (b.onclick = () => {
        display(i);
        cycle();
      }),
  );
  document.addEventListener("visibilitychange", cycle, options);
  motion.addEventListener(
    "change",
    () => {
      stopped = motion.matches || sessionPaused;
      play();
    },
    options,
  );
  scene.addEventListener(
    "pointermove",
    (e) => {
      if (stopped || e.pointerType === "touch") return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = sky.querySelector(".pathGuide").getBoundingClientRect();
        const dx = Math.max(
          -1,
          Math.min(1, (e.clientX - r.left - r.width * 0.5) / 330),
        );
        const dy = Math.max(
          -1,
          Math.min(1, (e.clientY - r.top - r.height * 0.4) / 240),
        );
        sky.style.setProperty("--dx", dx);
        sky.style.setProperty("--dy", dy);
      });
    },
    options,
  );
  scene.addEventListener(
    "pointerleave",
    () => {
      cancelAnimationFrame(raf);
      sky.style.setProperty("--dx", 0);
      sky.style.setProperty("--dy", 0);
    },
    options,
  );
  const protect = () => {
    const input = scene.querySelector(
      ".passwordBox input:focus, .passwordBox:focus-within input",
    );
    sky.classList.toggle("shy", input?.type === "password");
  };
  scene.addEventListener("focusin", protect, options);
  scene.addEventListener("focusout", () => queueMicrotask(protect), options);
  scene.addEventListener("click", protect, options);
  scene.addEventListener(
    "keydown",
    (e) => {
      const hint = scene.querySelector(".capsHint");
      if (hint)
        hint.hidden = !(
          e.target.type === "password" && e.getModifierState("CapsLock")
        );
    },
    options,
  );
  scene.addEventListener(
    "focusout",
    () => {
      const h = scene.querySelector(".capsHint");
      if (h) h.hidden = true;
    },
    options,
  );
  return () => {
    controller.abort();
    clearInterval(interval);
    cancelAnimationFrame(raf);
  };
}
let sessionPaused = false;
function accessForm(title, html, action, after, provider) {
  const login = title === "Sign in",
    register = title === "Create account",
    reset = title === "Reset password";
  const heading = login
    ? "Welcome back"
    : register
      ? "Create your account"
      : reset
        ? "Forgot password?"
        : title;
  const sub = login
    ? "Sign in to pick up where you left off."
    : register
      ? "Save your progress across all your devices."
      : reset
        ? "Enter your email to get a password reset link."
        : title === "Set your password"
          ? "Choose a password for your DevPath account."
          : "";
  const other = login
    ? `New to DevPath? <a href="#register">Create account</a>`
    : register
      ? `Already have an account? <a href="#login">Sign in</a>`
      : after;
  return `<section class="accessPage">
    ${accessScene()}
    <div class="accessMain">
      <a class="exitAccess" href="#home">${icon("arrow-left", 16)} Back to home</a>
      <div class="accessContent">
       <h2>${heading}${login ? "<span>.</span>" : ""}</h2>
       ${sub ? `<p>${sub}</p>` : ""}
       ${provider && config.google ? '<div id="googleAuth">Loading Google…</div><div class="authDivider">or continue with email</div>' : ""}
       <form>${html}<div class="capsHint" hidden>Caps Lock is on</div><button class="btn primary" type="submit"><span>${action}</span>${icon("arrow-right", 19)}</button></form>
       <div role="status" aria-live="polite"></div>
       <div class="accessSwitch">${other}</div>
      </div>
      <div class="accessMeta"><a href="/privacy.html">Privacy</a><i></i><a href="#contact">Get help</a></div>
    </div>
  </section>`;
}

function dressFields(formEl) {
  const eye = (shown) =>
    `<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/>${shown ? '<path d="M3 3L21 21" stroke-width="3"/>' : ""}</svg>`;
  const lock =
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/></svg>';
  for (const input of formEl.querySelectorAll("input")) {
    const holder = input.closest("label");
    const secret = input.type === "password";
    const row = document.createElement("div");
    row.className = "accessLabel";
    const label = document.createElement("label");
    label.htmlFor = input.id = "auth-" + input.name;
    label.textContent = holder.firstChild.textContent;
    row.append(label);
    if (
      input.name === "password" &&
      formEl.closest(".accessContent").querySelector('[href="#register"]')
    )
      row.insertAdjacentHTML(
        "beforeend",
        '<a href="#forgot">Forgot password?</a>',
      );
    const shell = secret ? input.parentNode : document.createElement("div");
    shell.classList.add("entryField");
    if (!secret) shell.append(input);
    shell.insertAdjacentHTML(
      "afterbegin",
      secret ? lock : icon(input.name === "email" ? "mail" : "user-round", 19),
    );
    input.placeholder = secret
      ? input.name === "new"
        ? "At least 12 characters"
        : "Enter your password"
      : input.name === "email"
        ? "you@example.com"
        : "Your name";
    if (secret) {
      const toggle = shell.querySelector("button");
      toggle.innerHTML = eye(false);
      const onClick = toggle.onclick;
      toggle.onclick = () => {
        onClick();
        toggle.innerHTML = eye(input.type === "text");
        input.focus({ preventScroll: true });
      };
    }
    const group = document.createElement("div");
    group.className = "accessField";
    group.append(row, shell);
    holder.replaceWith(group);
  }
}
