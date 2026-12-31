const studioKey = (s) => "dp_studio_" + (user?.email || "guest") + "_" + s;
const getLocal = (s, f) => {
  try {
    return JSON.parse(localStorage.getItem(studioKey(s))) ?? f;
  } catch {
    return f;
  }
};
const keep = (s, v) => localStorage.setItem(studioKey(s), JSON.stringify(v));
const compared = () =>
  getLocal("compare", [])
    .filter((id) => tracks.some((t) => t.id === id))
    .slice(-3);
const selected = () =>
  tracks.find((t) => t.id === location.hash.split("/")[1]) ||
  tracks.find((t) => t.id === getLocal("last", "")) ||
  tracks.find((t) => stats(t).count && stats(t).next >= 0) ||
  tracks[0];
const entries = {
  finder: ["wand-sparkles", "Track finder", "Choose a field and a project"],
  compare: [
    "git-compare-arrows",
    "Compare tracks",
    "See up to three paths side by side",
  ],
  planner: [
    "calendar-days",
    "Weekly planner",
    "Set a pace and export a study schedule",
  ],
  focus: ["timer", "Focus timer", "Time a session and log your minutes"],
  notes: ["notebook-pen", "Notebook", "Review or export your phase notes"],
  search: ["search", "Search everything", "Find a lesson, creator or project"],
  backup: ["download", "Backup & restore", "Keep a copy of local study data"],
  share: ["share-2", "Progress card", "Download your milestones as an image"],
};
const allTools = () =>
  Object.entries(entries)
    .map(
      ([key, [ico, title, desc]]) =>
        `<button class="feature" data-tool="${key}">${icon(ico, 23)}<span>${title}<small>${desc}</small></span>${icon("chevron-right", 16)}</button>`,
    )
    .join("");
function sheet(title, markup, wide = false) {
  const d = $("#utility");
  d.className = wide ? "broad" : "";
  d.innerHTML = `<div class="dialogTop"><h2 id="dlgtitle">${title}</h2><button aria-label="Close" data-dismiss>${icon("x")}</button></div>${markup}`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  d.querySelector("[data-dismiss]").focus();
  return d;
}
function syncUtilities() {
  $("#utility").close();
  $(".quick").innerHTML = icon("search", 19) + "<kbd>Ctrl K</kbd>";
  $(".toolNav").innerHTML = "Study tools " + icon("chevron-down", 14);
  document
    .querySelectorAll('[data-tool="compare"].compareOpen')
    .forEach(
      (b) =>
        (b.innerHTML =
          icon("git-compare-arrows", 17) +
          "Compare" +
          (compared().length ? " (" + compared().length + ")" : "")),
    );
  if ($(".road")) keep("last", selected().id);
  if (location.hash.startsWith("#path/"))
    $('nav [href="#tracks"]').classList.add("active");
  tickClock();
}
function picker(id, attr = "") {
  return `<select aria-label="Select track" ${attr}>${tracks.map((t) => `<option value="${t.id}" ${t.id === id ? "selected" : ""}>${t.title}</option>`).join("")}</select>`;
}
function finder(g) {
  if (g === undefined) {
    const d = sheet(
      "What would you like to build?",
      `<p>Choose a field to see its portfolio projects.</p><div class="fieldPick">${fields.map((label, i) => `<button data-field="${i}" style="--tone:${colors[i]}">${icon(tracks.find((t) => t.group === groups[i]).icon, 24)}${label}</button>`).join("")}</div>`,
      true,
    );
    d.querySelectorAll("[data-field]").forEach(
      (b) => (b.onclick = () => finder(+b.dataset.field)),
    );
  } else {
    const set = tracks.filter((t) => t.group === groups[g]);
    const d = sheet(
      fields[g],
      `<p>Pick the project you want to finish.</p>${set.map((t) => `<button class="feature" data-pick="${t.id}">${icon(t.icon, 23)}<span>${esc(projects[t.id][0])}<small>${t.steps.length} phases</small></span>${icon("chevron-right", 17)}</button>`).join("")}<button class="textBtn" data-tool="finder">Choose another field</button>`,
    );
    d.querySelectorAll("[data-pick]").forEach(
      (b) =>
        (b.onclick = () => {
          const t = tracks.find((t) => t.id === b.dataset.pick);
          sheet(
            "Your match",
            `<h3>${t.title}</h3><p>${t.description}</p><div class="match">${t.steps.map((step, i) => `<span>${i + 1}. ${esc(step[0])}</span>`).join("")}</div><a class="btn primary" href="#path/${t.id}">Open track ${icon("arrow-right")}</a><button class="textBtn" data-tool="finder">Start again</button>`,
          );
        }),
    );
  }
}
function universal() {
  const d = sheet(
    "Search everything",
    `<input id="allSearch" aria-label="Search" type="search" placeholder="Search lessons, projects, tracks, creators…"><div id="hits"></div>`,
  );
  const data = [];
  tracks.forEach((t) => {
    data.push(
      [t.title, t.id, t.group, "layers"],
      [
        projects[t.id][0],
        t.id + "/project",
        "Project · " + t.title,
        "folder-open",
      ],
    );
    t.steps.forEach(([label, , links], i) => {
      data.push([label, t.id + "/" + (i + 1), t.title, "route"]);
      for (const [, name, author] of links)
        data.push([
          name,
          t.id + "/" + (i + 1),
          (author || "Resource") + " · " + t.title,
          author ? "circle-play" : "book-open",
        ]);
    });
  });
  const input = d.querySelector("input");
  input.oninput = () => {
    const q = input.value.trim().toLowerCase();
    const rows = data
      .filter(([label, , detail]) =>
        (label + " " + detail).toLowerCase().includes(q),
      )
      .sort(
        (a, b) =>
          Number(b[0].toLowerCase().startsWith(q)) -
          Number(a[0].toLowerCase().startsWith(q)),
      );
    $("#hits").innerHTML =
      rows
        .slice(0, 35)
        .map(
          ([title, path, subtitle, ico]) =>
            `<a class="feature" href="#path/${path}">${icon(ico, 20)}<span>${esc(title)}<small>${esc(subtitle)}</small></span>${icon("arrow-up-right", 16)}</a>`,
        )
        .join("") || "<p>No matches. Try a different skill.</p>";
  };
  input.oninput();
  input.focus();
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("#hits a")?.click();
  };
}
function refreshCompare(ids) {
  keep("compare", ids);
  document
    .querySelectorAll("[data-compare]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", ids.includes(b.dataset.compare)),
    );
  const btn = $(".compareOpen");
  if (btn)
    btn.innerHTML =
      icon("git-compare-arrows", 17) +
      "Compare" +
      (ids.length ? " (" + ids.length + ")" : "");
}
function compare() {
  const ids = compared(),
    set = ids.map((id) => tracks.find((t) => t.id === id));
  const d = sheet(
    "Compare tracks",
    `<p>Choose up to three tracks. Compare the topics, workload and final project.</p>
 ${
   ids.length < 3
     ? `<select aria-label="Add a track" id="pickmore"><option value="">+ Add a track</option>${tracks
         .filter((t) => !ids.includes(t.id))
         .map((t) => `<option value="${t.id}">${t.title}</option>`)
         .join("")}</select>`
     : ""
 }
 <div class="versus">${set
   .map((t) => {
     const s = stats(t);
     return `<section style="--tone:${colors[groups.indexOf(t.group)]}"><div>${icon(t.icon, 26)}<button aria-label="Remove ${t.title}" data-drop="${t.id}">${icon("x")}</button></div><h3>${t.title}</h3><p>${t.steps.length} phases · ${s.total} checkpoints</p><b>Key topics</b><ul>${t.steps.map(([label]) => `<li>${esc(label)}</li>`).join("")}</ul><b>Final project</b><p>${esc(projects[t.id][0])}</p><a href="#path/${t.id}" class="btn">Open track ${icon("arrow-right", 15)}</a></section>`;
   })
   .join("")}</div>`,
    true,
  );
  if ($("#pickmore"))
    $("#pickmore").onchange = (e) => {
      if (e.target.value) {
        refreshCompare([...ids, e.target.value]);
        compare();
      }
    };
  d.querySelectorAll("[data-drop]").forEach(
    (b) =>
      (b.onclick = () => {
        refreshCompare(ids.filter((id) => id !== b.dataset.drop));
        compare();
      }),
  );
}
function download(filename, content, type = "text/plain") {
  const a = document.createElement("a");
  a.download = filename;
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const formatDate = (d) =>
  d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
function planner(trackId = selected().id) {
  const t = tracks.find((t) => t.id === trackId),
    s = stats(t),
    pace = getLocal("pace:" + t.id, 3);
  const d = sheet(
    "Weekly planner",
    `<p>Plan your remaining lessons and project milestones.</p>${picker(t.id)}
 <label class="pace">Checkpoints per week <b>${pace}</b><input type="range" min="1" max="14" value="${pace}"></label><div id="schedule"></div>`,
  );
  d.querySelector("select").onchange = (e) => planner(e.target.value);
  const todo = [
    ...t.steps.map((step, i) =>
      step[2].filter((_, j) => !checks(t, i + 1)[j]).map((l) => l[1]),
    ),
    projects[t.id].slice(1).filter((_, j) => !checks(t, 0)[j]),
  ].flat();
  const range = d.querySelector("input");
  range.oninput = () => {
    const n = Number(range.value),
      weeks = Math.ceil(todo.length / n),
      end = new Date();
    end.setDate(end.getDate() + 7 * weeks);
    keep("pace:" + t.id, n);
    $(".pace b").textContent = n;
    const rows = Array.from({ length: weeks }, (_, i) =>
      todo.slice(n * i, n * (i + 1)),
    );
    $("#schedule").innerHTML = weeks
      ? `<div class="summaryStat"><b>${weeks} ${weeks === 1 ? "week" : "weeks"}</b>Target finish · ${formatDate(end)}</div>
 <button class="btn primary" id="planExport">${icon("calendar-days")} Export to calendar</button>
 ${rows.map((tasks, i) => `<details ${i ? "" : "open"}><summary>Week ${i + 1} · ${tasks.length} tasks ${icon("chevron-down")}</summary><ol>${tasks.map((name) => `<li>${esc(name)}</li>`).join("")}</ol></details>`).join("")}`
      : "<p>All checkpoints completed!</p>";
    if (weeks)
      $("#planExport").onclick = () => {
        const dt = (date) =>
          [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
          ].join("");
        const encode = (v) =>
          v
            .replaceAll("\\", "\\\\")
            .replaceAll(",", "\\,")
            .replaceAll(";", "\\;")
            .replaceAll("\n", "\\n");
        const events = rows.map((tasks, i) => {
          const start = new Date();
          start.setDate(start.getDate() + 7 * i);
          return [
            "BEGIN:VEVENT",
            "UID:devpath-" + t.id + "-" + dt(start) + "@devpath.local",
            "DTSTAMP:" +
              new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
              "Z",
            "DTSTART;VALUE=DATE:" + dt(start),
            "SUMMARY:" + encode(t.title + " • Week " + (i + 1)),
            "DESCRIPTION:" + encode(tasks.join("\n")),
            "END:VEVENT",
          ];
        });
        download(
          t.id + "-plan.ics",
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//DevPath//Study Planner//EN",
            ...events.flat(),
            "END:VCALENDAR",
          ].join("\r\n") + "\r\n",
          "text/calendar",
        );
      };
  };
  range.oninput();
}
function setupRoad(t) {
  $(".projectLink").insertAdjacentHTML(
    "afterend",
    `<div class="studyLinks"><button data-tool="planner">${icon("calendar-days", 16)} Plan</button><button data-tool="focus">${icon("timer", 16)} Focus</button><button data-tool="notes">${icon("notebook-pen", 16)} Notes</button></div>`,
  );
  document.querySelectorAll("[data-phase]").forEach((phase) => {
    const n = phase.dataset.phase,
      key = "note:" + t.id + ":" + n;
    const slot = document.createElement("div");
    slot.className = "noteslot";
    slot.innerHTML = `<label>${icon("notebook-pen", 17)} Phase notes <span>Saved on this device</span><textarea rows="3" placeholder="Add a takeaway, a question, or a link…" aria-label="Phase notes"></textarea></label>`;
    const area = slot.querySelector("textarea");
    area.value = getLocal(key, "");
    area.oninput = () => {
      try {
        keep(key, area.value);
        slot.querySelector("span").textContent = "Saved on this device";
      } catch {
        slot.querySelector("span").textContent =
          "Storage full · copy your note";
      }
    };
    phase.querySelector(".phase").append(slot);
  });
}
function noteList() {
  return tracks
    .flatMap((t) =>
      [...t.steps.map((s) => s[0]), "Portfolio project"].map((title, i) => {
        const n = i === t.steps.length ? 0 : i + 1;
        return { title, t, n, text: getLocal("note:" + t.id + ":" + n, "") };
      }),
    )
    .filter((x) => x.text.trim());
}
function notes() {
  const rows = noteList();
  const d = sheet(
    "Notebook",
    `<p>Notes saved on this device · ${rows.length}</p>${rows.length ? '<input type="search" aria-label="Filter notes" placeholder="Search notes…"><button class="textBtn" id="exportNotes">Download Markdown</button><div id="noteRows"></div>' : `<p>Add a note under a lesson or project to find it here.</p><a class="btn" href="#path/${selected().id}">Open roadmap</a>`}`,
  );
  if (!rows.length) return;
  const input = d.querySelector("input");
  input.oninput = () => {
    $("#noteRows").innerHTML =
      rows
        .filter((x) =>
          (x.text + x.title + x.t.title)
            .toLowerCase()
            .includes(input.value.toLowerCase()),
        )
        .map(
          (x) =>
            `<a class="noteRow" href="#path/${x.t.id}/${x.n || "project"}"><small>${x.t.title}</small><h3>${esc(x.title)}</h3><p dir="auto">${esc(x.text)}</p></a>`,
        )
        .join("") || "<p>No notes match.</p>";
  };
  input.oninput();
  $("#exportNotes").onclick = () =>
    download(
      "DevPath-notes.md",
      rows
        .map((x) => "## " + x.t.title + " — " + x.title + "\n\n" + x.text)
        .join("\n\n"),
      "text/markdown",
    );
}
const clockState = () => getLocal("timer", { minutes: 25, left: 1500, end: 0 });
const dayKey = () => new Date().toLocaleDateString("sv-SE");
function tickClock() {
  const t = clockState(),
    top = $("#timeTop");
  if (!top) return;
  const secs = t.end
    ? Math.max(0, Math.ceil((t.end - Date.now()) / 1000))
    : t.left;
  const str =
    String(Math.floor(secs / 60)).padStart(2, "0") +
    ":" +
    String(secs % 60).padStart(2, "0");
  top.hidden = !t.end;
  top.textContent = str;
  if ($("#clock")) $("#clock").textContent = str;
  if (t.end && !secs) {
    const log = getLocal("sessions", {});
    log[dayKey()] = (log[dayKey()] || 0) + t.minutes;
    keep("sessions", log);
    keep("timer", { minutes: t.minutes, left: t.minutes * 60, end: 0 });
    celebrate();
    if ($("#clock")) focusPanel(true);
    if (location.hash === "#learning") {
      learning();
      dashboard();
    }
  }
}
function focusPanel(finished = false) {
  const t = clockState();
  const d = sheet(
    "Focus timer",
    `<p>${finished ? "Session complete. Take a short break." : "Close this window to study while the timer runs."}</p>
 <div id="clock"></div><div class="durations">${[15, 25, 45, 60].map((n) => `<button aria-pressed="${t.minutes === n}" data-min="${n}" ${t.end ? "disabled" : ""}>${n} min</button>`).join("")}</div>
 <div class="buttons"><button class="btn primary" id="run">${icon(t.end ? "pause" : "play")} ${t.end ? "Pause" : t.left < t.minutes * 60 ? "Resume" : "Start"}</button><button class="btn" id="resetClock">${icon("rotate-ccw")} Reset</button></div><p>Today · ${getLocal("sessions", {})[dayKey()] || 0} minutes completed</p>`,
  );
  const reset = (n) => {
    keep("timer", { minutes: n, end: 0, left: n * 60 });
    focusPanel();
  };
  d.querySelectorAll("[data-min]").forEach(
    (b) => (b.onclick = () => reset(+b.dataset.min)),
  );
  $("#run").onclick = () => {
    if (t.end) {
      t.left = Math.max(1, Math.ceil((t.end - Date.now()) / 1000));
      t.end = 0;
    } else t.end = Date.now() + 1000 * t.left;
    keep("timer", t);
    focusPanel();
  };
  $("#resetClock").onclick = () => reset(t.minutes);
  tickClock();
}
function facts() {
  const minutes = Object.values(getLocal("sessions", {})).reduce(
    (a, b) => a + b,
    0,
  );
  const count = tracks.reduce((a, t) => a + stats(t).count, 0);
  const xp = count * 10 + minutes;
  return { count, minutes, xp, level: Math.floor(Math.sqrt(xp / 50)) + 1 };
}
function dashboard() {
  const { level, xp, count, minutes } = facts();
  const next = [selected(), ...tracks].find(
    (t) => stats(t).count && stats(t).next >= 0,
  );
  const node = $(".page>p");
  node.insertAdjacentHTML(
    "afterend",
    `<div class="metrics"><a href="${next ? "#path/" + next.id : "#tracks"}">${next ? "Continue learning" : "Get started"}<b>${next ? next.title : "Browse tracks"} ${icon("arrow-up-right")}</b></a><button data-tool="share">Level ${level} · Share<b>${xp} XP</b></button><button data-tool="planner">Checkpoints · Plan<b>${count}</b></button><button data-tool="focus">Focus time<b>${minutes} min</b></button></div><div class="studyLinks"><button data-tool="notes">${icon("notebook-pen")} Notebook</button><button data-tool="backup">${icon("download")} Backup</button><button data-tool="compare">${icon("git-compare-arrows")} Compare</button></div>`,
  );
}
function share() {
  const { level, xp, count, minutes } = facts();
  const d = sheet(
    "Progress card",
    '<canvas width="1200" height="630" id="badge"></canvas><p>10 XP per checkpoint and 1 XP per focus minute.</p><button class="btn primary">Download PNG</button>',
  );
  const c = $("#badge").getContext("2d"),
    g = c.createLinearGradient(0, 0, 1200, 630);
  g.addColorStop(0, "#161438");
  g.addColorStop(0.72, "#5b24af");
  g.addColorStop(1, "#da66ad");
  c.fillStyle = g;
  c.fillRect(0, 0, 1200, 630);
  c.strokeStyle = "#ffffff2e";
  for (let i = 0; i < 38; i++) {
    c.beginPath();
    c.arc(1110, 320, 80 + i * 9, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = "#fff";
  c.font = "800 48px Manrope";
  c.fillText("DevPath", 80, 102);
  c.font = "800 118px Manrope";
  c.fillText("Level " + level, 78, 280);
  c.font = "600 58px Inter";
  c.fillText(xp + " XP", 80, 377);
  c.font = "400 36px Inter";
  c.fillText(
    count + " checkpoints    /    " + minutes + " minutes of focus",
    80,
    536,
  );
  d.querySelector(".btn").onclick = () => {
    const link = document.createElement("a");
    link.href = c.canvas.toDataURL();
    link.download = "DevPath.png";
    link.click();
  };
}
function backup() {
  const d = sheet(
    "Backup & restore",
    `<p>Save your local notes, study pace, minutes and bookmarks${user ? ". Account checkpoints stay on the server." : " and guest checkpoints."} Restore adds missing items and keeps existing notes.</p><button id="saveLocal" class="btn primary">Download backup</button><label>Import a DevPath Studio backup<input type="file" accept=".json"></label><p role="status"></p>`,
  );
  const data = () => {
    const notes = noteList().map(({ t, n, text }) => [t.id, n, text]);
    const values = {
      format: "DevPath-Studio-1",
      marks: saved(),
      sessions: getLocal("sessions", {}),
      notes,
      pace: tracks.map((t) => [t.id, getLocal("pace:" + t.id, null)]),
    };
    if (!user) values.progress = progress;
    return values;
  };
  $("#saveLocal").onclick = () =>
    download("devpath-backup.json", JSON.stringify(data()), "application/json");
  d.querySelector("input").onchange = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file || file.size > 5000000) throw Error();
      const v = JSON.parse(await file.text());
      if (
        v.format !== "DevPath-Studio-1" ||
        !Array.isArray(v.marks) ||
        !Array.isArray(v.notes) ||
        !Array.isArray(v.pace)
      )
        throw Error();
      const changes = [];
      for (const t of tracks) {
        const pace = v.pace.find((row) => row[0] === t.id)?.[1];
        if (
          Number.isInteger(pace) &&
          pace > 0 &&
          pace <= 14 &&
          !getLocal("pace:" + t.id, 0)
        )
          changes.push([studioKey("pace:" + t.id), pace]);
        for (const [id, n, text] of v.notes) {
          const k = "note:" + id + ":" + n;
          if (
            id === t.id &&
            Number.isInteger(n) &&
            n >= 0 &&
            n <= t.steps.length &&
            typeof text === "string" &&
            !getLocal(k, "")
          )
            changes.push([studioKey(k), text]);
        }
        if (!user && v.progress) {
          const valid = t.steps.map((_, i) => i + 1);
          const cps = [
            1,
            2,
            3,
            ...t.steps.flatMap((s, i) =>
              s[2].map((_, j) => (i + 1) * 100 + j + 1),
            ),
          ];
          for (const [id, allowed] of [
            [t.id, valid],
            ["cp:" + t.id, cps],
          ]) {
            const list = v.progress[id] || [];
            changes.push([
              key(id),
              Array.from(
                new Set([
                  ...read(key(id)),
                  ...list.filter((n) => allowed.includes(n)),
                ]),
              ),
            ]);
          }
        }
      }
      const log = getLocal("sessions", {});
      for (const [date, n] of Object.entries(v.sessions || {}))
        if (
          /^\d{4}-\d\d-\d\d$/.test(date) &&
          Number.isInteger(n) &&
          n > 0 &&
          n <= 1440
        )
          log[date] = Math.max(log[date] || 0, n);
      changes.push(
        [studioKey("sessions"), log],
        [
          saveKey(),
          Array.from(
            new Set([
              ...saved(),
              ...v.marks.filter((id) => tracks.some((t) => t.id === id)),
            ]),
          ),
        ],
      );
      for (const [k, value] of changes)
        localStorage.setItem(k, JSON.stringify(value));
      location.reload();
    } catch {
      d.querySelector("[role=status]").textContent =
        "Could not import. Check the file format and browser storage.";
    }
  };
}
function showTool(name) {
  $("#nav").classList.remove("show");
  if (name === "tools") {
    sheet(
      "Study tools",
      `<div class="toolsGrid">${allTools()}</div><p>Notes, plans, focus time and bookmarks stay on this device.</p><button class="textBtn" id="help">How DevPath works</button>`,
      true,
    );
    $("#help").onclick = () => {
      $("#utility").close();
      modal.showModal();
    };
    return;
  }
  const actions = {
    finder,
    compare,
    planner,
    notes,
    focus: focusPanel,
    search: universal,
    backup,
    share,
  };
  actions[name]?.();
}
document.addEventListener("click", (e) => {
  const tool = e.target.closest("[data-tool]"),
    cmp = e.target.closest("[data-compare]");
  if (e.target.closest("[data-dismiss]") || e.target.closest("#utility a"))
    $("#utility").close();
  if (tool) showTool(tool.dataset.tool);
  if (cmp) {
    const id = cmp.dataset.compare,
      ids = compared();
    if (!ids.includes(id) && ids.length === 3) return compare();
    const next = ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];
    refreshCompare(next);
    if (next.length === 2) compare();
  }
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    if (!modal.open) universal();
  }
  if (e.key === "Escape") $("#nav").classList.remove("show");
});
setInterval(tickClock, 1000);
