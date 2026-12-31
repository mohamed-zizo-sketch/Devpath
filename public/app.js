const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (name, size = 19) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
const main = $("#main"),
  modal = $("#how");
let config = {},
  user = null,
  progress = {},
  filter = "All tracks",
  term = "",
  dispose,
  unavailable = false;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || [];
  } catch {
    return [];
  }
};
const key = (id) => "devpath_progress_" + id;
const saveKey = () => "dp_bookmarks_" + (user?.email || "guest");
const saved = () => read(saveKey());
const done = (t) => progress?.[t.id] || [];
const colors = [
  "#a888ff",
  "#659dff",
  "#59efc4",
  "#46d7fc",
  "#ff934c",
  "#ff64be",
  "#baff5d",
  "#fa5b6e",
  "#8488ff",
];
async function api(path, body) {
  const r = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const data = await r
    .json()
    .catch(() => ({ error: "Account services are offline." }));
  if (!r.ok || data.error)
    throw Object.assign(Error(data.error || "Please try again."), {
      status: r.status,
      recovery: data.recovery,
    });
  return data;
}
async function session() {
  try {
    config =
      location.protocol === "file:" ? { offline: true } : await api("me");
    user = config.user;
    unavailable = !!config.offline;
  } catch {
    unavailable = true;
    user = null;
  }
  progress = {};
  if (user) {
    try {
      for (const p of await api("progress"))
        (progress[p.track_id] ??= []).push(p.phase_number);
    } catch {
      progress = null;
    }
  } else
    tracks.forEach((t) => {
      progress[t.id] = read(key(t.id));
      progress["cp:" + t.id] = read(key("cp:" + t.id));
    });
  $("#account").innerHTML = user
    ? icon("user-round") + " Profile"
    : "Sign in " + icon("arrow-right", 17);
  $("#account").href = user ? "#profile" : "#login";
}
function wave(n) {
  let lines = "";
  for (let j = 0; j < 21; j++) {
    const y = j * 4;
    lines += `<path d="M0 ${80 + y} C55 ${90 - y},87 ${y - 37},170 ${38 + y}"/>`;
  }
  return `<svg class="waves w${n % 3}" aria-hidden="true" viewBox="0 0 170 145" stroke="currentColor" stroke-width=".8" fill="none">${lines}</svg>`;
}
function cards(list) {
  return (
    list
      .map((t) => {
        const n = tracks.indexOf(t),
          s = stats(t);
        return `<article style="--accent:${colors[groups.indexOf(t.group)]}">${wave(n)}
  <a class="card" href="#path/${t.id}"><span class="tile">${icon(t.icon, 26)}</span>
  <h3>${t.title}</h3><p>${t.description}</p>${s.count ? `<div class="mini"><span style="width:${s.pct}%"></span></div>` : ""}
  <div class="meta">${icon("layers", 16)} ${s.count ? s.pct + "% complete" : t.steps.length + " phases"} <span>·</span> ${s.count ? s.count + "/" + s.total + " checkpoints" : "1 project"} ${icon("arrow-right")}</div></a>
  <button class="compareBtn" data-compare="${t.id}" aria-label="Compare ${t.title}" aria-pressed="${compared().includes(t.id)}" title="Compare">${icon("git-compare-arrows", 19)}</button><button class="save" data-save="${t.id}" aria-label="Bookmark ${t.title}" aria-pressed="${saved().includes(t.id)}">${icon("bookmark", 20)}</button></article>`;
      })
      .join("") || "<p>No matching tracks. Try another skill or field.</p>"
  );
}
function results() {
  const q = term.trim().toLowerCase();
  const list = tracks.filter(
    (t) =>
      (filter === "All tracks" || t.group === filter) &&
      [
        t.title,
        t.description,
        t.group,
        projects[t.id][0],
        ...t.steps.map((s) => s[0]),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  $("#list").innerHTML = grouped(list);
  $("#total").textContent = list.length;
  document
    .querySelectorAll("[data-group]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.group === filter));
}
function home() {
  main.innerHTML = `<section class="hero"><canvas aria-hidden="true" id="land"></canvas><div class="wrap">
 <div class="eyebrow">${icon("sparkles", 16)} 32 tracks <i></i> 9 fields <i></i> 100% free</div>
<h1>Find your <em>tech path.</em></h1>
<p>Learn with free YouTube courses, step-by-step roadmaps,<br class="wide"> and real projects you can add to your portfolio.</p>
<div class="buttons"><a class="btn primary" href="#tracks">Explore tracks ${icon("arrow-down", 18)}</a><button class="btn" data-tool="finder">${icon("wand-sparkles", 18)} Find my track</button></div></div>
<div class="orbit" aria-label="Browse career fields" role="region" aria-roledescription="carousel"><div id="deck"></div></div>
<div class="drive"><button id="prevSlide" aria-label="Previous field">${icon("chevron-left")}</button><div id="steps"></div><button id="nextSlide" aria-label="Next field">${icon("chevron-right")}</button><button id="auto"></button></div></section>
 <section id="tracks" class="wrap"><div class="head"><h2>Explore tracks <small id="total"></small></h2>
 <label class="search">${icon("search")}<input type="search" aria-label="Search tracks" placeholder="Search tracks or skills..." value="${esc(term)}"><kbd>/</kbd></label></div>
 <div class="filters">${["All tracks", ...groups].map((g) => `<button data-group="${g}">${g}</button>`).join("")}</div>
 <div id="list"></div></section>`;
  dispose = landscape();
  setupCatalog();
  $(".search input").oninput = (e) => {
    term = e.target.value;
    results();
  };
  results();
}
const back =
  '<a class="back" href="#tracks">' + icon("arrow-left") + " All tracks</a>";
function checks(t, n) {
  const nItems = n ? t.steps[n - 1][2].length : 3;
  const ids = progress?.["cp:" + t.id] || [];
  return Array.from(
    { length: nItems },
    (_, i) => (n > 0 && done(t).includes(n)) || ids.includes(n * 100 + i + 1),
  );
}
function stats(t) {
  const parts = t.steps.map((s, i) => checks(t, i + 1)).concat([checks(t, 0)]);
  const all = parts.flat(),
    count = all.filter(Boolean).length;
  const next = parts.findIndex((part) => part.includes(false));
  return {
    count,
    total: all.length,
    pct: Math.round((100 * count) / all.length),
    next: next === t.steps.length ? 0 : next < 0 ? -1 : next + 1,
    project: checks(t, 0).filter(Boolean).length,
  };
}
function grouped(list, isProject = false) {
  return (
    groups
      .map((g, i) => {
        const set = list.filter((t) => t.group === g);
        if (!set.length) return "";
        return `<section class="family" style="--tone:${colors[i]}"><div class="familyTitle"><span>${icon(set[0].icon, 21)} ${g}</span><i></i><button aria-expanded="true">${set.length} ${isProject ? "projects" : "tracks"} ${icon("chevron-down", 17)}</button></div><div class="grid">${isProject ? set.map((t) => `<article style="--accent:${colors[groups.indexOf(t.group)]}">${wave(i)}<a class="card" href="#path/${t.id}/project"><span class="tile">${icon(t.icon, 24)}</span><h3>${esc(projects[t.id][0])}</h3><p>${t.title}</p><div class="meta">${stats(t).project}/3 milestones ${icon("arrow-right")}</div></a></article>`).join("") : cards(set)}</div></section>`;
      })
      .join("") || "<p>No matches. Try a different skill or field.</p>"
  );
}
function projectPage() {
  main.innerHTML = `<section class="wrap page">${back}<div class="head"><h2>Portfolio projects <small>32</small></h2><label class="search">${icon("search")}<input type="search" placeholder="Search projects or tracks..." aria-label="Search projects"></label></div><div id="shelf">${grouped(tracks, true)}</div></section>`;
  $(".search input").oninput = (e) => {
    const q = e.target.value.trim().toLowerCase();
    const list = tracks.filter((t) =>
      [t.group, t.title, ...projects[t.id]].join(" ").toLowerCase().includes(q),
    );
    $("#shelf").innerHTML = grouped(list, true);
    $("h2 small").textContent = list.length;
  };
}
function path(t) {
  const phaseLink = location.hash.split("/")[2];
  const projectRequested =
    phaseLink === "project" ||
    (+phaseLink > 0 && !!t.steps[+phaseLink - 1] && /^\d+$/.test(phaseLink));
  const active = projectRequested ? Number(phaseLink) || 0 : stats(t).next;
  const item = (n, i, html) =>
    `<div class="checkpoint"><button class="tick" data-n="${n}" data-index="${i}" aria-label="${esc(n ? t.steps[n - 1][2][i][1] : projects[t.id][i + 1])}" aria-pressed="false">${icon("check", 15)}</button>${html}</div>`;
  const phase = (
    n,
    title,
    body,
    links,
  ) => `<details data-phase="${n}" ${active === n ? "open" : ""}>
 <summary><b>${n ? String(n).padStart(2, "0") : icon("folder-open")}</b><span>${esc(title)}<small class="status"></small></span>${icon("chevron-down")}</summary>
 <div class="phase"><p>${esc(body)}</p>
 ${
   n
     ? links
         .map(([url, label, author], i) =>
           item(
             n,
             i,
             `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${icon(author ? "circle-play" : "book-open", 20)}<span>${esc(label)}<small>${author ? esc(author) + " · YouTube" : "Reading & practice"}</small></span>${icon("arrow-up-right", 16)}</a>`,
           ),
         )
         .join("")
     : projects[t.id]
         .slice(1)
         .map((step, i) => item(n, i, `<span>${esc(step)}</span>`))
         .join("")
 }
 <button class="btn" data-step="${n}"></button></div></details>`;
  main.innerHTML = `<section class="wrap page road">${back}<div class="tag">${icon(t.icon)} ${t.group}</div><h2>${t.title}</h2><p>${t.description}</p>
 <div class="roadGrid"><aside class="panel overview"><div class="ring"><strong></strong></div>
 <strong id="count"></strong><p id="detailCount"></p><button id="resume" class="primary btn"></button>
 <div id="jump"></div><button class="projectLink">${icon("folder-open")} Portfolio project</button>
 <p>${!progress ? "Progress unavailable. Reload before saving." : !user ? 'Saved on this device. <a href="#login">Sign in</a> for account progress.' : "Saved to your account."}</p></aside>
 <div class="timeline"><div role="alert"></div><div class="subhead">Learning roadmap</div>
 ${t.steps.map(([title, desc, links], i) => phase(i + 1, title, desc, links)).join("")}
 <div class="subhead">Portfolio project</div>${phase(0, projects[t.id][0], "Build this project as you learn. Check off each deliverable and include the result in your portfolio.")}</div></div>
 <div class="notice" role="status" aria-live="polite"></div></section>`;
  const jump = (n) => {
    const box = $('[data-phase="' + n + '"]');
    box.open = true;
    box.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
    box.querySelector("summary").focus({ preventScroll: true });
  };
  $(".projectLink").onclick = () => jump(0);
  function update() {
    const s = stats(t);
    $(".ring strong").textContent = progress ? s.pct + "%" : "—";
    $(".ring").style.setProperty("--pct", s.pct + "%");
    $("#count").textContent = progress
      ? done(t).length + " of " + t.steps.length + " phases complete"
      : "Progress unavailable";
    $("#detailCount").textContent = progress
      ? s.count +
        " / " +
        s.total +
        " checkpoints · " +
        s.project +
        "/3 project steps"
      : "";
    $("#resume").innerHTML =
      (s.next === -1
        ? "Review project"
        : s.next === 0
          ? "Continue project"
          : (s.count ? "Resume" : "Start") + " phase " + s.next) +
      icon("arrow-right", 17);
    $("#resume").onclick = () => jump(Math.max(0, s.next));
    $("#jump").innerHTML = t.steps
      .map(
        ([label], i) =>
          `<button class="${done(t).includes(i + 1) ? "finished" : s.next === i + 1 ? "current" : ""}" data-jump="${i + 1}">${done(t).includes(i + 1) ? icon("check", 16) : String(i + 1).padStart(2, "0")} <span>${esc(label)}</span></button>`,
      )
      .join("");
    $("#jump").onclick = (e) => {
      const btn = e.target.closest("button");
      if (btn) jump(+btn.dataset.jump);
    };
    document.querySelectorAll("[data-phase]").forEach((box) => {
      const n = +box.dataset.phase,
        values = checks(t, n),
        k = values.filter(Boolean).length,
        full = k === values.length;
      box.classList.toggle("complete", full);
      box.classList.toggle("current", s.next === n);
      box.querySelector(".status").textContent = full
        ? "Completed · " + k + "/" + k
        : (s.next === n ? "Up next · " : "") +
          k +
          " / " +
          values.length +
          " checkpoints";
      box.querySelectorAll(".tick").forEach((b, i) => {
        b.setAttribute("aria-pressed", values[i]);
        b.disabled = !progress;
      });
      const btn = box.querySelector("[data-step]");
      btn.innerHTML =
        icon(full ? "check" : "circle") +
        (full
          ? "Completed · Undo"
          : n
            ? "Mark phase complete"
            : "Mark project complete");
      btn.disabled = !progress;
    });
  }
  setupRoad(t);
  update();
  if (projectRequested)
    requestAnimationFrame(() => {
      if ($(".timeline")) jump(active);
    });
  let timer;
  $(".timeline").onclick = async (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const n = +btn.closest("details").dataset.phase,
      values = checks(t, n);
    if (btn.hasAttribute("data-step")) values.fill(!values.every(Boolean));
    else values[+btn.dataset.index] = !values[+btn.dataset.index];
    const state = progress,
      cp = "cp:" + t.id,
      alert = $("[role=alert]"),
      notice = $(".notice");
    const partial = (state[cp] || []).filter((k) => Math.floor(k / 100) !== n);
    values.forEach((v, i) => {
      if (v) partial.push(n * 100 + i + 1);
    });
    const phasesDone = done(t).filter((k) => k !== n);
    if (n && values.every(Boolean)) phasesDone.push(n);
    document
      .querySelectorAll(".timeline button")
      .forEach((b) => (b.disabled = true));
    alert.textContent = "";
    try {
      if (user) await api("progress", { id: t.id, n, checks: values });
      else {
        localStorage.setItem(key(cp), JSON.stringify(partial));
        localStorage.setItem(key(t.id), JSON.stringify(phasesDone));
      }
      state[cp] = partial;
      state[t.id] = phasesDone;
      if (!btn.isConnected) return;
      update();
      const s = stats(t);
      if (values.every(Boolean)) celebrate();
      notice.textContent =
        s.next === -1
          ? "Track & project complete!"
          : values.every(Boolean)
            ? n
              ? "Phase complete"
              : "Project complete"
            : "Checkpoint saved";
      notice.classList.add("visible");
      clearTimeout(timer);
      timer = setTimeout(() => notice.classList.remove("visible"), 2100);
    } catch (err) {
      if (btn.isConnected) {
        update();
        alert.textContent = err.message;
        notice.textContent = err.message;
        notice.classList.add("visible");
        clearTimeout(timer);
        timer = setTimeout(() => notice.classList.remove("visible"), 4000);
      }
    }
  };
}

function learning() {
  const started = tracks.filter((t) => progress && stats(t).count),
    book = tracks.filter((t) => saved().includes(t.id));
  main.innerHTML = `<section class="wrap page">${back}<h2>My Learning</h2><p>${user ? "Your account progress · Bookmarks on this device" : "Guest progress and bookmarks on this device"}</p><h3>Started</h3><div class="grid">${started.length ? cards(started) : progress ? "<p>Complete a checkpoint to see it here.</p>" : "Progress unavailable."}</div><h3>Bookmarks</h3><div class="grid">${book.length ? cards(book) : "<p>Bookmark a track to save it here.</p>"}</div></section>`;
}
const field = (label, name, type = "text", required = true) =>
  `<label>${label}<input name="${name}" type="${type}" ${required ? "required" : ""} ${type === "email" ? 'autocapitalize="none" spellcheck="false" maxlength="150"' : ""} autocomplete="${type === "password" ? (name === "new" ? "new-password" : "current-password") : name}"></label>`;
const email = field("Email", "email", "email"),
  newPassword = field("New password · 12+ characters", "new", "password"),
  password = field("Password", "password", "password");
function form(title, html, action, submit, after = "", provider = false) {
  const access =
    provider || title === "Set your password" || title === "Keep your progress";
  if (access) {
    dispose?.();
    main.innerHTML = accessForm(title, html, action, after, provider);
    dispose = animateAccess(main.querySelector(".accessPage"));
  } else
    main.innerHTML = `<section class="narrow form">${back}<div class="panel"><h2>${title}</h2><form>${html}<button class="btn primary" type="submit">${action} ${icon("arrow-right")}</button></form><div role="status" aria-live="polite"></div>${after}</div></section>`;
  const formEl = main.querySelector("form"),
    msg = main.querySelector("[role=status]");
  const button = formEl.querySelector("[type=submit]");
  for (const input of main.querySelectorAll("input[type=password]")) {
    const wrap = document.createElement("div"),
      toggle = document.createElement("button");
    wrap.className = "passwordBox";
    input.after(wrap);
    toggle.type = "button";
    toggle.textContent = "Show";
    toggle.setAttribute("aria-label", "Show password");
    toggle.onclick = () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.textContent = show ? "Hide" : "Show";
      toggle.setAttribute("aria-label", toggle.textContent + " password");
    };
    wrap.append(input, toggle);
    if (input.name === "new") {
      input.minLength = 12;
      input.oninput = () =>
        input.setCustomValidity(
          [...input.value].length < 12 || !input.value.trim()
            ? "Use at least 12 characters."
            : new TextEncoder().encode(input.value).length > 72
              ? "Use at most 72 bytes. Some characters use multiple bytes."
              : "",
        );
    }
  }
  if (access) dressFields(formEl);
  if (unavailable) {
    button.disabled = true;
    formEl.onsubmit = (e) => e.preventDefault();
    msg.textContent =
      "Account services are unavailable. Reload to retry or continue learning as a guest.";
    return;
  }
  if (provider && config.google) googleLogin();
  formEl.onsubmit = async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    formEl.setAttribute("aria-busy", "true");
    msg.classList.remove("sent", "failed");
    msg.textContent = "Please wait…";
    try {
      msg.textContent =
        (await submit(Object.fromEntries(new FormData(e.target)))) || "";
      if (access && msg.textContent) msg.classList.add("sent");
    } catch (e) {
      msg.classList.add("failed");
      msg.textContent = e.message;
    } finally {
      formEl.removeAttribute("aria-busy");
      button.disabled = false;
    }
  };
}
async function enter() {
  await session();
  if (!user)
    throw Error(
      unavailable
        ? "Could not confirm your session. Reload and try again."
        : "Your session could not be saved. Allow cookies for DevPath and sign in again.",
    );
  location.hash = "learning";
}
// One GIS initialization per document. Only the current form handles the response.
let googlePrompt;
async function prepareGoogle(prompt) {
  const { nonce } = await api("nonce", {});
  if (!window.google?.accounts?.id) {
    await new Promise((ok, bad) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.onload = ok;
      script.onerror = () => {
        script.remove();
        bad(
          Error("Google could not load. Check your connection or use email."),
        );
      };
      document.head.append(script);
    });
  }
  window.google.accounts.id.initialize({
    client_id: config.google,
    nonce,
    callback: (response) => prompt.handle?.(response),
  });
}
async function googleLogin(link = false) {
  const target = $("#googleAuth"),
    msg = main.querySelector("[role=status]");
  if (!config.google || !target) return;
  let stopSizing;
  // Never carry a consumed, expired or guest challenge into another session.
  if (
    googlePrompt &&
    (googlePrompt.owner !== user?.email || googlePrompt.expires <= Date.now())
  ) {
    location.reload();
    return;
  }
  target.textContent = "Loading Google…";
  const retry = () => {
    stopSizing?.();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn";
    btn.textContent = "Retry Google sign-in";
    btn.onclick = () => googleLogin(link);
    target.replaceChildren(btn);
  };
  try {
    if (!googlePrompt) {
      const prompt = { owner: user?.email, expires: Date.now() + 295000 };
      googlePrompt = prompt;
      prompt.ready = prepareGoogle(prompt).catch((error) => {
        googlePrompt = null;
        throw error;
      });
    }
    await googlePrompt.ready;
    if (!target.isConnected) return;
    target.replaceChildren();
    googlePrompt.handle = async ({ credential }) => {
      if (!target.isConnected || target.dataset.busy) return;
      target.dataset.busy = "true";
      msg.textContent = "Verifying your Google account…";
      try {
        await api("google", {
          credential,
          link,
          password: link ? $("#linkPwd").value : undefined,
        });
        googlePrompt.expires = 0;
        await enter();
      } catch (e) {
        if (!target.isConnected) return;
        if (e.recovery && !link) {
          form(
            "Keep your progress",
            `<p>Google verified <strong>${esc(e.recovery.email)}</strong>. Set a new DevPath password to connect Google to this account and sign out other sessions. Your saved checkpoints stay with you.</p>` +
              (e.recovery.admin ? password : "") +
              newPassword,
            "Reset password & connect Google",
            async (b) => {
              await api("google", {
                credential,
                recover: true,
                newPassword: b.new,
                password: b.password,
              });
              googlePrompt.expires = 0;
              await enter();
            },
            '<a href="#login" id="cancelGoogle">Back to sign in</a>',
          );
          $("#cancelGoogle").onclick = () => {
            if (location.hash === "#login") render();
          };
          return;
        }
        msg.textContent = e.message;
        if (e.status === 401) googlePrompt.expires = 0;
        delete target.dataset.busy;
        retry();
      }
    };
    // Google fixes the iframe width at render time. Reuse the same sign-in
    // challenge and redraw only the button when its container changes width.
    let width, timer;
    const draw = () => {
      const next = Math.max(200, Math.min(400, target.clientWidth));
      if (!target.isConnected || next === width || target.dataset.busy) return;
      width = next;
      target.replaceChildren();
      window.google.accounts.id.renderButton(target, {
        theme: "outline",
        size: "large",
        locale: "en",
        text: link
          ? "continue_with"
          : location.hash === "#register"
            ? "signup_with"
            : "signin_with",
        width,
        shape: "rectangular",
      });
    };
    draw();
    if (target.closest(".accessContent")) {
      const resize = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(draw, 120);
      });
      resize.observe(target);
      const cleanup = dispose;
      dispose = () => {
        stopSizing?.();
        cleanup?.();
      };
      stopSizing = () => {
        resize.disconnect();
        clearTimeout(timer);
        dispose = cleanup;
      };
    }
  } catch (error) {
    msg.textContent = error.message;
    retry();
  }
}
function accountPage(page, token) {
  if (page === "register" && !config.mail && !user)
    return form(
      "Create account",
      field("Name", "name") + email + newPassword,
      "Create account",
      async (b) => {
        await api("register", {
          name: b.name,
          email: b.email,
          password: b.new,
        });
        await enter();
      },
      '<a href="#login">Back to sign in</a>',
      true,
    );
  if (page === "password" && user)
    return form(
      "Change password",
      password + newPassword,
      "Change password",
      async (b) => {
        await api("password", { password: b.password, newPassword: b.new });
        await session();
        if (!user) throw Error("Please sign in with your new password.");
        main.querySelector("form").reset();
        return "Password updated. Other sessions signed out.";
      },
      '<a href="#profile">Back to profile</a>',
    );
  if (page === "contact")
    return form(
      "Contact us",
      field("Name", "name") +
        email +
        field("Subject", "subject") +
        '<label>Message<textarea name="message" required maxlength="5000"></textarea></label>',
      "Send message",
      async (body) => {
        await api("contact", body);
        $("form").reset();
        return "Message sent.";
      },
    );
  if (page === "finish")
    return form(
      "Set your password",
      (location.hash.endsWith("/reset")
        ? ""
        : field("Name (optional)", "name", "text", false)) + newPassword,
      location.hash.endsWith("/reset") ? "Save new password" : "Continue",
      async (b) => {
        await api("finish", { token, name: b.name, password: b.new });
        await enter();
      },
      `<a href="${location.hash.endsWith("/reset") ? "#forgot" : "#register"}">Request a new link</a>`,
    );
  if ((page === "email" || page === "forgot") && !config.mail) {
    main.innerHTML = `<section class="narrow form">${back}<div class="panel"><h2>Recover your account</h2>
    ${config.google ? '<p>Continue with the same Google account. For an existing Gmail or Google Workspace address, confirm the connection to keep your progress.</p><div id="googleAuth"></div>' : ""}
    <div role="status"></div><p>Email reset is currently unavailable. If you signed up on an older version, try the original device. A guest profile stays on that device.</p>
    <p><a href="#contact">Contact support</a> · <a href="#login">Back to sign in</a></p></div></section>`;
    googleLogin();
    return;
  }
  if (page === "email" || page === "forgot" || (page === "register" && !user))
    return form(
      page === "register" ? "Create account" : "Reset password",
      email,
      page === "register" ? "Send confirmation email" : "Send reset link",
      async (b) => {
        await api("email", { ...b, reset: page !== "register" });
        return page === "register"
          ? "Check your inbox. The link expires in 15 minutes."
          : "If an account exists, a reset link will arrive shortly. It expires in 15 minutes.";
      },
      '<p><a href="#login">Back to sign in</a></p>',
      true,
    );
  if (user) {
    form(
      "Your profile",
      `<p>${esc(user.email)}</p>` + field("Name", "name"),
      "Update name",
      async (b) => {
        await api("profile", b);
        await session();
        return "Profile updated.";
      },
      `<p><a href="#password">Change password</a>${config.mail ? ' · <a href="#email">Reset by email</a>' : ""}</p>${user.linked ? "Google connected" : !config.google ? "" : `<h3>Link Google</h3><label>Current password<input type="password" autocomplete="current-password" id="linkPwd"></label><div id="googleAuth"></div>`}
  <p>${user.role === "admin" ? '<a href="#admin">Admin dashboard</a>' : ""}</p><button class="btn" id="logout">Sign out</button>`,
    );
    main.querySelector("input[name=name]").value = user.name;
    if (!user.linked) googleLogin(true);
    $("#logout").onclick = async () => {
      try {
        await api("logout", {});
        await session();
        location.hash = "home";
      } catch (e) {
        main.querySelector("[role=status]").textContent = e.message;
      }
    };
  } else {
    form(
      "Sign in",
      email + password,
      "Sign in",
      async (b) => {
        try {
          await api("login", b);
        } catch (error) {
          if (error.status === 401)
            throw Error(
              "Invalid email or password. Check the email you registered with and Caps Lock, or use Forgot password.",
            );
          throw error;
        }
        await enter();
      },
      '<div class="authLinks"><a href="#register">Create account</a><a href="#forgot">Forgot password?</a></div>',
      true,
    );
  }
}
async function admin() {
  main.innerHTML = '<section class="narrow" id="admin">Loading…</section>';
  const box = $("#admin");
  try {
    const d = await api("admin");
    box.innerHTML =
      back +
      ["users", "messages"]
        .map(
          (k) =>
            `<h2>${d[k].length} ${k}</h2>` +
            d[k]
              .map(
                (row) =>
                  '<div class="panel">' +
                  Object.values(row).map(esc).join(" · ") +
                  "</div>",
              )
              .join(""),
        )
        .join("");
  } catch (e) {
    box.textContent = e.message;
  }
}
function render() {
  if (googlePrompt) googlePrompt.handle = null;
  const [page, id] = location.hash.slice(1).split("/");
  dispose?.();
  dispose = null;
  modal.close();
  $("#nav").classList.remove("show");
  document
    .querySelectorAll("nav a")
    .forEach((a) =>
      a.classList.toggle("active", a.hash === "#" + (page || "home")),
    );
  if (page === "path" && tracks.some((t) => t.id === id))
    path(tracks.find((t) => t.id === id));
  else if (page === "projects") projectPage();
  else if (page === "learning") learning();
  else if (page === "admin") admin();
  else if (
    [
      "register",
      "email",
      "forgot",
      "password",
      "profile",
      "contact",
      "finish",
      "login",
    ].includes(page)
  )
    accountPage(page, id);
  else home();
  if (page === "learning") dashboard();
  syncUtilities();
  document.title =
    (page && page !== "home"
      ? $("main h2")?.textContent || "Roadmaps"
      : "Free tech roadmaps") + " · DevPath";
  if (page === "tracks") $("#tracks").scrollIntoView();
  else scrollTo(0, 0);
}
$("#menu").innerHTML = icon("menu", 24);
$("#menu").onclick = () => $("#nav").classList.toggle("show");
$("#close").innerHTML = icon("x");
$("#close").onclick = () => modal.close();
modal.querySelector("a").onclick = () => modal.close();
main.onclick = (e) => {
  const toggle = e.target.closest(".familyTitle button");
  if (toggle) {
    const grid = toggle.parentElement.nextElementSibling;
    grid.hidden = !grid.hidden;
    toggle.setAttribute("aria-expanded", !grid.hidden);
    return;
  }
  const b = e.target.closest("[data-group]"),
    s = e.target.closest("[data-save]");
  if (b) {
    filter = b.dataset.group;
    results();
  }
  if (s) {
    const id = s.dataset.save,
      next = saved().includes(id)
        ? saved().filter((x) => x !== id)
        : [...saved(), id];
    localStorage.setItem(saveKey(), JSON.stringify(next));
    if (location.hash === "#learning") {
      learning();
      dashboard();
    } else s.setAttribute("aria-pressed", next.includes(id));
  }
};
onkeydown = (e) => {
  if (
    e.key === "/" &&
    $(".search input") &&
    e.target.tagName !== "INPUT" &&
    !modal.open &&
    !document.querySelector("dialog[open]") &&
    e.target.tagName !== "TEXTAREA"
  ) {
    e.preventDefault();
    $(".search input").focus();
  }
};
let ready = false;
onhashchange = () => {
  if (ready) render();
};
if (!location.hash || location.hash === "#home" || location.hash === "#tracks")
  render();
session().then(() => {
  ready = true;
  if ($("#list") && ["", "#home", "#tracks"].includes(location.hash)) {
    results();
    syncUtilities();
  } else render();
});
