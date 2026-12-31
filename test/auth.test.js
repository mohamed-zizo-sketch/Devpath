const { test } = require("node:test");
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const request = require("supertest");
const bcrypt = require("bcryptjs");
const { adapter } = require("../db");
const { createApp } = require("../server");
const tracks = require("../public/catalog");
test("original phases and video links", () => {
  assert.equal(tracks.length, 32);
  assert.equal(new Set(tracks.map((t) => t.id)).size, 32);
  for (const t of tracks) {
    assert.ok(
      t.steps.some((s) => s[2].some(([url]) => url.includes("youtu"))),
      t.title,
    );
    for (const [title, body, links] of t.steps) {
      assert.ok(title && body && links.length);
      for (const [url, label] of links)
        assert.ok(label && /^https?:/.test(url));
    }
  }
});
test("legacy login, authorization, progress, Google linking and reset", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(require("fs").readFileSync("postgres.sql", "utf8"));
  const db = adapter(
    {
      query: pg.query.bind(pg),
      connect: () => ({ query: pg.query.bind(pg), release() {} }),
    },
    true,
  );
  const email = "learner@gmail.com",
    password = "private password";
  await db.query(
    "INSERT INTO users(full_name,email,password_hash) VALUES('Original',?,?)",
    [email, await bcrypt.hash(password, 5)],
  );
  await db.query(
    "INSERT INTO user_progress(user_id,track_id,phase_number) VALUES (1,'ai',4)",
  );
  process.env.GOOGLE_CLIENT_ID = "test-only";
  let sent;
  const app = createApp(
    db,
    async (nonce) => ({ sub: "1234", email_verified: true, email, nonce }),
    {
      sendMail: (m) => {
        sent = m;
      },
    },
  );
  const a = request.agent(app),
    b = request.agent(app);
  const post = (url, data = {}, agent = a) =>
    agent
      .post("/api/" + url)
      .set("Origin", "http://localhost:" + (process.env.PORT || 3000))
      .send(data);
  await a.post("/api/login").send({ email, password }).expect(403);
  await a.get("/api/progress").expect(401);
  await post("login", { email, password: "bad" }).expect(401);
  const login = await post("login", { email, password }).expect(200);
  assert.match(login.headers["set-cookie"][0], /HttpOnly/);
  await a.get("/api/admin").expect(403);
  await post("progress", { id: "vision", n: 2, done: true }).expect(200);
  await post("progress", { id: "vision", n: 88, done: true }).expect(400);
  let credential = (await post("nonce", {}, b)).body.nonce;
  await post("google", { credential }, b).expect(409);
  credential = (await post("nonce")).body.nonce;
  await post("google", { credential: "wrong", password, link: true }).expect(
    401,
  );
  await post("google", { credential, password, link: true }).expect(200);
  await post("google", { credential }).expect(401);
  await post("logout").expect(200);
  await a.get("/api/progress").expect(401);
  credential = (await post("nonce", {}, b)).body.nonce;
  await post("google", { credential }, b).expect(200);
  assert.deepEqual(
    (await b.get("/api/progress")).body.map((r) => r.track_id).sort(),
    ["ai", "vision"],
  );
  await post("email", { email }).expect(200);
  checkEmail(sent, true);
  const token = sent.text.match(/finish\/([a-f0-9]+)/)[1];
  await post("finish", { token, password: "another password" }).expect(200);
  await post("finish", { token, password }).expect(401);
  await b.get("/api/progress").expect(401);
  assert.equal((await db.query("SELECT * FROM users")).length, 1);
  assert.equal((await a.get("/api/progress")).body.length, 2);
});
test("new Google account and first email registration are isolated", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(require("fs").readFileSync("postgres.sql", "utf8"));
  const db = adapter(
    {
      query: pg.query.bind(pg),
      connect: () => ({ query: pg.query.bind(pg), release() {} }),
    },
    true,
  );
  process.env.GOOGLE_CLIENT_ID = "test-only";
  let sent;
  const app = createApp(
    db,
    async (nonce) => ({
      sub: "123456",
      email_verified: true,
      email: "new@gmail.com",
      nonce,
    }),
    {
      sendMail: (m) => {
        sent = m;
      },
    },
  );
  const a = request.agent(app),
    b = request.agent(app);
  const post = (agent, url, data = {}) =>
    agent
      .post("/api/" + url)
      .set("Origin", "http://localhost:" + (process.env.PORT || 3000))
      .send(data);
  const credential = (await post(a, "nonce")).body.nonce;
  await post(a, "google", { credential }).expect(200);
  await post(a, "progress", { id: "ai", n: 3, done: true }).expect(200);
  await post(b, "email", { email: "second@example.com" }).expect(200);
  checkEmail(sent, false);
  const token = sent.text.match(/finish\/([a-f0-9]+)/)[1];
  await post(b, "finish", {
    token,
    password: "very good password",
    name: "Second",
  }).expect(200);
  assert.equal((await b.get("/api/progress")).body.length, 0);
  assert.equal((await a.get("/api/progress")).body.length, 1);
  const progressOf = async (agent) =>
    (await agent.get("/api/progress").expect(200)).body;
  const marks = tracks.find((t) => t.id === "ai").steps[0][2].map(() => false);
  marks[0] = true;
  await post(a, "progress", { id: "ai", n: 1, checks: marks }).expect(200);
  await post(a, "progress", {
    id: "ai",
    n: 0,
    checks: [true, false, true],
  }).expect(200);
  await post(a, "progress", { id: "ai", n: 0, checks: [true] }).expect(400);
  await post(a, "progress", {
    id: "cp:ai",
    n: 0,
    checks: [true, true, true],
  }).expect(400);
  assert.deepEqual(
    (await progressOf(a))
      .filter((r) => r.track_id === "cp:ai")
      .map((r) => r.phase_number)
      .sort((a, b) => a - b),
    [1, 3, 101],
  );
  assert.deepEqual(await progressOf(b), []);
  await post(a, "progress", {
    id: "ai",
    n: 1,
    checks: marks.fill(true),
  }).expect(200);
  assert.ok(
    (await progressOf(a)).some(
      (r) => r.track_id === "ai" && r.phase_number === 1,
    ),
  );
  await post(a, "progress", {
    id: "ai",
    n: 1,
    checks: marks.fill(false),
  }).expect(200);
  assert.equal((await progressOf(a)).length, 3);
  assert.equal((await db.query("SELECT * FROM users")).length, 2);
  await pg.exec(require("fs").readFileSync("postgres.sql", "utf8"));
  assert.equal((await db.query("SELECT * FROM users")).length, 2);
});
function checkEmail(sent, reset) {
  const url = sent.text.match(/https?:\/\/[^\s]+/)[0];
  assert.ok(url.endsWith("/reset") === reset);
  assert.ok(sent.html.includes('href="' + url + '"'));
  assert.match(
    sent.subject,
    reset ? /Reset your DevPath password/ : /Confirm your DevPath email/,
  );
  assert.match(sent.html, reset ? />Reset password&/ : />Confirm email&/);
  assert.match(sent.html, /Expires in 15 minutes/);
  assert.ok(!sent.html.replace(/<[^>]+>/g, "").includes(url));
  assert.ok(sent.html.includes('src="cid:' + sent.attachments[0].cid + '"'));
  assert.equal(sent.attachments[0].contentType, "image/jpeg");
  assert.ok(sent.attachments[0].content.length > 1000);
}
test("every track has a unique project and every phase has credited video", () => {
  const projects = require("../public/projects");
  assert.equal(new Set(tracks.map((t) => projects[t.id][0])).size, 32);
  for (const t of tracks) {
    assert.equal(projects[t.id].length, 4);
    for (const [name, , links] of t.steps) {
      assert.ok(
        links.some(
          ([u, title, author]) => u.includes("youtu") && title && author,
        ),
        name,
      );
      assert.ok(links.length < 100);
    }
  }
});
test("production gate preserves existing rows, supports password signup without SMTP", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  const { prepare } = require("../release.cjs");
  await pg.exec(
    require("fs")
      .readFileSync("postgres.sql", "utf8")
      .split("CREATE TABLE IF NOT EXISTS dp_google")[0],
  );
  await assert.rejects(prepare(pg));
  await pg.exec(
    "INSERT INTO users(full_name,email,password_hash) VALUES('Old','old@example.org','legacy'); INSERT INTO user_progress(user_id,track_id,phase_number) VALUES(1,'ai',4),(1,'uiux',7); INSERT INTO contact_messages(name,email,message) VALUES('Old','old@example.org','Hello')",
  );
  const snapshot = async () =>
    Promise.all(
      ["users", "user_progress", "contact_messages"].map(
        async (table) =>
          (await pg.query("SELECT * FROM " + table + " ORDER BY id")).rows,
      ),
    );
  const before = await snapshot();
  await prepare(pg);
  await prepare(pg);
  assert.deepEqual(await snapshot(), before);
  const db = adapter(
    {
      query: pg.query.bind(pg),
      connect: () => ({ query: pg.query.bind(pg), release() {} }),
    },
    true,
  );
  const a = request.agent(createApp(db, undefined, null));
  await a.get("/api/ready").expect(200);
  const post = (email) =>
    a
      .post("/api/register")
      .set("Origin", "http://localhost:" + (process.env.PORT || 3000))
      .send({
        email,
        name: "New",
        password: "a secure password",
        role: "admin",
      });
  await post("old@example.org").expect(409);
  assert.deepEqual(await snapshot(), before);
  await post("new@example.org").expect(200);
  assert.equal((await a.get("/api/me")).body.user.role, "user");
});
test("Google recovery keeps progress, requires confirmation and invalidates old sessions", async (t) => {
  const pg = new PGlite();
  t.after(() => pg.close());
  await pg.exec(require("fs").readFileSync("postgres.sql", "utf8"));
  const db = adapter(
    {
      query: pg.query.bind(pg),
      connect: () => ({ query: pg.query.bind(pg), release() {} }),
    },
    true,
  );
  const password = "original passphrase",
    newPassword = "replacement passphrase",
    email = "old@gmail.com";
  const hashed = await bcrypt.hash(password, 5);
  await db.query(
    "INSERT INTO users(full_name,email,password_hash,role) VALUES('Learner',' Old@Gmail.com ',?,'user'),('Staff','staff@school.edu',?,'admin'),('Third','other@example.com',?,'user')",
    [hashed, hashed, hashed],
  );
  await db.query(
    "INSERT INTO user_progress(user_id,track_id,phase_number) VALUES(1,'ai',4)",
  );
  process.env.GOOGLE_CLIENT_ID = "test-only";
  let claims = { sub: "student", email, email_verified: true };
  const app = createApp(
    db,
    async (nonce, id) => {
      assert.equal(id, "test-only");
      return { ...claims, nonce };
    },
    null,
  );
  const a = request.agent(app),
    b = request.agent(app);
  const post = (agent, path, data = {}) =>
    agent
      .post("/api/" + path)
      .set("Origin", "http://localhost:" + (process.env.PORT || 3000))
      .send(data);
  await post(a, "login", { email, password }).expect(200);
  await post(b, "register", { email, password, name: "duplicate" }).expect(409);
  const credential = (await post(b, "nonce")).body.nonce;
  await post(b, "nonce").expect(200);
  const info = await post(b, "google", { credential }).expect(409);
  assert.deepEqual(info.body.recovery, { email, admin: false });
  await b.get("/api/progress").expect(401);
  await post(b, "google", {
    credential,
    recover: true,
    newPassword: "weak",
  }).expect(400);
  await a.get("/api/progress").expect(200);
  await post(b, "google", { credential, recover: true, newPassword }).expect(
    200,
  );
  await a.get("/api/progress").expect(401);
  await post(a, "login", { email, password }).expect(401);
  await post(a, "login", { email, password: newPassword }).expect(200);
  assert.equal((await a.get("/api/me")).body.user.linked, true);
  assert.deepEqual((await b.get("/api/progress")).body, [
    { track_id: "ai", phase_number: 4 },
  ]);
  await post(b, "password", {
    password: "wrong",
    newPassword: password,
  }).expect(403);
  await post(b, "password", {
    password: newPassword,
    newPassword: password,
  }).expect(200);
  await a.get("/api/progress").expect(401);
  await b.get("/api/progress").expect(200);
  const c = (await post(a, "nonce")).body.nonce;
  const recovery = { credential: c, recover: true, newPassword };
  claims = { sub: "other", email: "other@example.com", email_verified: true };
  await post(a, "google", recovery).expect(403);
  claims = {
    sub: "staff",
    email: "staff@school.edu",
    email_verified: false,
    hd: "school.edu",
  };
  await post(a, "google", recovery).expect(401);
  claims.email_verified = true;
  await post(a, "google", recovery).expect(403);
  await post(a, "google", { ...recovery, password }).expect(200);
  assert.equal((await a.get("/api/me")).body.user.role, "admin");
  assert.equal((await db.query("SELECT id FROM users")).length, 3);
  assert.equal((await db.query("SELECT user_id FROM dp_google")).length, 2);
});
