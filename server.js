require("dotenv").config({ quiet: true });
const express = require("express"),
  bcrypt = require("bcryptjs"),
  crypto = require("node:crypto");
const { OAuth2Client } = require("google-auth-library");
const { rateLimit } = require("express-rate-limit");
const { connect, adapter, postgres } = require("./db");
const tracks = require("./public/catalog");
const env = process.env,
  port = env.PORT || 3000;
const rand = () => crypto.randomBytes(32).toString("hex");
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");
const fail = (message, status = 400) => {
  throw Object.assign(new Error(message), { publicStatus: status });
};
const clean = (s, n) => (typeof s === "string" ? s.trim().slice(0, n) : "");
const emailOf = (s) => {
  const email = clean(s, 151).toLowerCase();
  if (
    email.length > 150 ||
    !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)
  )
    fail("Enter a valid email address.");
  return email;
};
const dummy = bcrypt.hashSync(rand(), 12);
const google = new OAuth2Client();
async function googlePayload(token, id) {
  try {
    return (
      await google.verifyIdToken({ idToken: token, audience: id })
    ).getPayload();
  } catch {
    fail("Google verification failed.", 401);
  }
}
function createApp(
  db,
  verify = googlePayload,
  mail = env.SMTP_URL && require("nodemailer").createTransport(env.SMTP_URL),
) {
  const app = express();
  const origin =
    env.APP_ORIGIN ||
    (env.VERCEL_ENV === "production"
      ? "https://devpath-delta-flame.vercel.app"
      : "http://localhost:" + port);
  const secure = origin.startsWith("https://");
  const options = { httpOnly: true, secure, sameSite: "lax", path: "/" };
  const sid = secure ? "__Host-dp" : "dp";
  const client = env.GOOGLE_CLIENT_ID?.trim();
  if (env.VERCEL) app.set("trust proxy", 1);
  const g = "https://accounts.google.com";
  app.use(
    require("helmet")({
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      contentSecurityPolicy: {
        directives: {
          scriptSrc: ["'self'", g],
          frameSrc: [g],
          connectSrc: ["'self'", g],
          styleSrc: ["'self'", "'unsafe-inline'", g],
          upgradeInsecureRequests: secure ? [] : null,
        },
      },
    }),
  );
  app.use(express.static(__dirname + "/public"));
  app.use(
    "/api",
    require("cookie-parser")(),
    express.json({ limit: "16kb" }),
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      if (
        req.method !== "GET" &&
        (req.headers.origin !== origin || !req.is("application/json"))
      )
        return res.status(403).json({ error: "Invalid request origin." });
      if (!db && req.path === "/me" && req.method === "GET")
        return res.json({ offline: true });
      if (!db || (!secure && (env.VERCEL || env.NODE_ENV === "production")))
        return res.status(503).json({
          error: "Account services are offline. You can still explore tracks.",
        });
      next();
    },
  );
  const limit = rateLimit({
    windowMs: 900000,
    limit: 25,
    message: { error: "Try again in 15 minutes." },
  });
  app.use(
    [
      "/api/login",
      "/api/register",
      "/api/google",
      "/api/email",
      "/api/finish",
      "/api/contact",
      "/api/password",
    ],
    limit,
  );
  app.use(
    "/api/nonce",
    rateLimit({
      windowMs: 300000,
      limit: 40,
      message: { error: "Please retry Google sign-in in a few minutes." },
    }),
  );
  const route = (path, fn, method = "post") =>
    app[method]("/api/" + path, async (req, res, next) => {
      try {
        const digest = hash(req.cookies[sid]);
        const [user] = req.cookies[sid]
          ? await db.query(
              "SELECT u.id,u.full_name,u.email,u.role,u.is_verified,g.subject FROM dp_tokens t JOIN users u ON u.id=t.user_id LEFT JOIN dp_google g ON g.user_id=u.id WHERE t.digest=? AND t.purpose='session' AND t.expires>?",
              [digest, Date.now()],
            )
          : [];
        const requireUser = () => user || fail("Please sign in again.", 401);
        const issue = async (q, purpose, uid, email, ms) => {
          const token = rand();
          await q(
            "INSERT INTO dp_tokens(digest,purpose,user_id,email,expires) VALUES(?,?,?,?,?)",
            [hash(token), purpose, uid, email, Date.now() + ms],
          );
          return token;
        };
        const session = async (uid, expectedHash) => {
          const ms = 12 * 3600000;
          const token = await db.transaction(async (q) => {
            if (expectedHash) {
              const [current] = await q(
                "SELECT password_hash FROM users WHERE id=? FOR UPDATE",
                [uid],
              );
              if (current?.password_hash !== expectedHash)
                fail("Account changed. Please sign in again.", 401);
            }
            await q("DELETE FROM dp_tokens WHERE digest=? OR expires<=?", [
              digest,
              Date.now(),
            ]);
            return issue(q, "session", uid, null, ms);
          });
          res.cookie(sid, token, { ...options, maxAge: ms });
          return { ok: true };
        };
        res.json(
          await fn({
            body: req.body || {},
            user,
            requireUser,
            session,
            issue,
            res,
            req,
            digest,
            q: db.query,
          }),
        );
      } catch (e) {
        next(e);
      }
    });
  route(
    "me",
    async ({ user }) => ({
      user: user
        ? {
            name: user.full_name,
            email: user.email,
            role: user.role,
            linked: !!user.subject,
          }
        : null,
      google: client || null,
      mail: !!mail,
    }),
    "get",
  );
  route("logout", async ({ q, digest, res }) => {
    await q("DELETE FROM dp_tokens WHERE digest=?", [digest]);
    res.clearCookie(sid, options);
    return { ok: true };
  });
  // Older imports can contain whitespace or mixed-case email addresses.
  // Never combine or pick between two accounts that normalize to one address.
  const byEmail = async (q, email) => {
    const rows = await q(
      "SELECT id,email,role,password_hash FROM users WHERE LOWER(TRIM(email))=? LIMIT 2",
      [email],
    );
    if (rows.length > 1)
      fail("Please contact support to verify this account.", 409);
    return rows[0];
  };
  route("login", async ({ body, q, session, req, issue }) => {
    const email = emailOf(body.email);
    // Share failed-attempt limits across serverless instances without storing IPs.
    const key = hash(JSON.stringify([req.ip, email]));
    await q("DELETE FROM dp_tokens WHERE purpose='attempt' AND expires<=?", [
      Date.now(),
    ]);
    const attempts = await q(
      "SELECT digest FROM dp_tokens WHERE purpose='attempt' AND email=? LIMIT 10",
      [key],
    );
    if (attempts.length >= 10)
      fail("Too many attempts. Please try again in 15 minutes.", 429);
    await issue(q, "attempt", null, key, 900000);
    const u = await byEmail(q, email);
    const password = typeof body.password === "string" ? body.password : "";
    const valid = await bcrypt.compare(password, u?.password_hash || dummy);
    if (!u || !valid || !password) fail("Invalid email or password.", 401);
    if (u.role === "admin" && password.length < 12)
      fail(
        mail
          ? "Reset the administrator password by email first."
          : client
            ? "Use the matching Google account and your current password to upgrade this administrator login."
            : "Administrator password reset requires a verified recovery method. Contact the site owner.",
        403,
      );
    await q("DELETE FROM dp_tokens WHERE purpose='attempt' AND email=?", [key]);
    return session(u.id, u.password_hash);
  });
  route("register", async ({ body, session }) => {
    if (mail) fail("Use the email verification link.");
    const email = emailOf(body.email),
      name = clean(body.name, 100);
    if (!name) fail("Enter your name.");
    const pwd = await strong(body.password);
    const uid = await db.transaction(async (q) => {
      if (await byEmail(q, email))
        fail("Account already exists. Please sign in.", 409);
      await q(
        "INSERT INTO users(full_name,email,password_hash,role,is_verified) VALUES(?,?,?,'user',false)",
        [name, email, pwd],
      );
      return (await q("SELECT id FROM users WHERE email=?", [email]))[0].id;
    });
    return session(uid);
  });
  route(
    "ready",
    async ({ q }) => {
      await q(
        "SELECT u.id, p.phase_number, t.digest, g.subject FROM users u LEFT JOIN user_progress p ON p.user_id=u.id LEFT JOIN dp_tokens t ON t.user_id=u.id LEFT JOIN dp_google g ON g.user_id=u.id LIMIT 0",
      );
      return { ready: true };
    },
    "get",
  );
  route("nonce", async ({ issue, q, res, user }) => {
    if (!client) fail("Google is unavailable.", 503);
    await q("DELETE FROM dp_tokens WHERE expires<=?", [Date.now()]);
    const nonce = await issue(q, "google", user?.id || null, null, 300000);
    res.cookie(sid + "-nonce-" + nonce.slice(0, 16), nonce, {
      ...options,
      maxAge: 300000,
    });
    return { nonce };
  });
  const add = async (q, name, email, password) => {
    await q(
      "INSERT INTO users(full_name,email,password_hash,role,is_verified) VALUES(?,?,?,'user',true)",
      [name, email, password],
    );
    return (await q("SELECT id FROM users WHERE email=?", [email]))[0].id;
  };
  const consume = async (q, t, p) => {
    const [row] = await q(
      "SELECT * FROM dp_tokens WHERE digest=? AND purpose=? AND expires>? FOR UPDATE",
      [hash(t), p, Date.now()],
    );
    if (!row) fail("This link or challenge expired. Please try again.", 401);
    await q("DELETE FROM dp_tokens WHERE digest=?", [hash(t)]);
    return row;
  };
  route("google", async ({ req, user, body, session, res }) => {
    if (!client || typeof body.credential !== "string" || !body.credential)
      fail("Start Google sign-in again.", 401);
    const p = await verify(body.credential, client);
    if (!p?.sub || typeof p.nonce !== "string" || p.email_verified !== true)
      fail("Google verification failed.", 401);
    const cookie = sid + "-nonce-" + p.nonce.slice(0, 16);
    const nonce = req.cookies[cookie];
    if (!nonce || nonce !== p.nonce)
      fail("Google sign-in expired. Please try again.", 401);
    const email = emailOf(p.email);
    const hosted =
      email.endsWith("@gmail.com") || (typeof p.hd === "string" && !!p.hd);
    const id = await db.transaction(async (q) => {
      const challenge = await consume(q, nonce, "google");
      if (challenge.user_id !== (user?.id || null))
        fail("Session changed.", 401);
      const [linked] = await q(
        "SELECT user_id FROM dp_google WHERE subject=?",
        [p.sub],
      );
      if (linked && !user) return linked.user_id;
      const existing = await byEmail(q, email);
      if (existing && !user) {
        const [account] = await q(
          "SELECT email,password_hash,role FROM users WHERE id=? FOR UPDATE",
          [existing.id],
        );
        const [other] = await q(
          "SELECT subject FROM dp_google WHERE user_id=?",
          [existing.id],
        );
        if (!account || emailOf(account.email) !== email || other || !hosted)
          fail(
            "Sign in with your original method, then check Google in your profile.",
            403,
          );
        const admin = account.role === "admin";
        if (body.recover !== true)
          throw Object.assign(
            new Error(
              "Confirm Google recovery to keep your account and progress.",
            ),
            { publicStatus: 409, recovery: { email, admin } },
          );
        if (
          admin &&
          (typeof body.password !== "string" ||
            !body.password ||
            !(await bcrypt.compare(body.password, account.password_hash)))
        )
          fail("Administrator recovery also needs the current password.", 403);
        const next = await strong(body.newPassword);
        await q("INSERT INTO dp_google(subject,user_id) VALUES(?,?)", [
          p.sub,
          existing.id,
        ]);
        await reset(q, existing.id, next);
        return existing.id;
      }
      if (body.recover || !!body.link !== !!user)
        fail("Session changed. Please try again.", 401);
      if (user) {
        if (
          !body.link ||
          linked ||
          user.subject ||
          emailOf(user.email) !== email ||
          typeof body.password !== "string" ||
          !body.password
        )
          fail("Use your matching Google account and current password.", 403);
        const [account] = await q(
          "SELECT password_hash FROM users WHERE id=? FOR UPDATE",
          [user.id],
        );
        if (!(await bcrypt.compare(body.password, account.password_hash)))
          fail("Incorrect password.", 403);
      } else if (!hosted)
        fail(
          "Verify your email through registration first, then link Google.",
          403,
        );
      const uid =
        user?.id ||
        (await add(
          q,
          clean(p.name, 100) || "Learner",
          email,
          await bcrypt.hash(rand(), 12),
        ));
      await q("INSERT INTO dp_google(subject,user_id) VALUES(?,?)", [
        p.sub,
        uid,
      ]);
      await q("UPDATE users SET is_verified=true WHERE id=?", [uid]);
      return uid;
    });
    res.clearCookie(cookie, options);
    return session(id);
  });
  route("email", async ({ q, body, issue }) => {
    if (!mail) fail("Email delivery is not configured.", 503);
    const email = emailOf(body.email);
    const u = await byEmail(q, email);
    await q("DELETE FROM dp_tokens WHERE expires<=?", [Date.now()]);
    if (body.reset === true && !u) return { ok: true };
    const token = await issue(q, "email", u?.id || null, email, 900000);
    await mail.sendMail({
      from: env.MAIL_FROM,
      to: { address: email },
      subject: "DevPath account access",
      text:
        "Use this private link within 15 minutes to " +
        (u ? "reset your password" : "finish registration") +
        ": " +
        origin +
        "/#finish/" +
        token +
        "\nIgnore this email if you did not request access.",
    });
    return { ok: true };
  });
  const strong = async (s) => {
    if (
      typeof s !== "string" ||
      [...s].length < 12 ||
      !s.trim() ||
      Buffer.byteLength(s) > 72
    )
      fail("Use at least 12 characters and at most 72 bytes.");
    return bcrypt.hash(s, 12);
  };
  async function reset(q, id, pwd) {
    await q(
      "UPDATE users SET password_hash=?,is_verified=true,reset_token=NULL,reset_expires=NULL WHERE id=?",
      [pwd, id],
    );
    await q("DELETE FROM dp_tokens WHERE user_id=?", [id]);
  }
  route("password", async ({ body, requireUser, session }) => {
    const uid = requireUser().id;
    const pwd = await db.transaction(async (q) => {
      const [account] = await q(
        "SELECT password_hash FROM users WHERE id=? FOR UPDATE",
        [uid],
      );
      if (
        typeof body.password !== "string" ||
        !body.password ||
        !(await bcrypt.compare(body.password, account.password_hash))
      )
        fail("Incorrect current password.", 403);
      const next = await strong(body.newPassword);
      await q("UPDATE users SET password_hash=? WHERE id=?", [next, uid]);
      await q("DELETE FROM dp_tokens WHERE user_id=?", [uid]);
      return next;
    });
    return session(uid, pwd);
  });
  route("finish", async ({ body, session }) => {
    const id = await db.transaction(async (q) => {
      const row = await consume(q, body.token, "email");
      const pwd = await strong(body.password);
      if (!row.user_id) {
        if (await byEmail(q, row.email))
          fail("Account already exists. Please sign in.", 409);
        const uid = await add(
          q,
          clean(body.name, 100) || "Learner",
          row.email,
          pwd,
        );
        await q("DELETE FROM dp_tokens WHERE purpose='email' AND email=?", [
          row.email,
        ]);
        return uid;
      }
      const [current] = await q(
        "SELECT email FROM users WHERE id=? FOR UPDATE",
        [row.user_id],
      );
      if (!current || emailOf(current.email) !== row.email)
        fail("Account changed. Request a new link.", 401);
      await reset(q, row.user_id, pwd);
      return row.user_id;
    });
    return session(id);
  });
  route("profile", async ({ requireUser, body, q }) => {
    const name = clean(body.name, 100);
    if (!name) fail("Enter your name.");
    await q("UPDATE users SET full_name=? WHERE id=?", [
      name,
      requireUser().id,
    ]);
    return { ok: true };
  });
  route(
    "progress",
    async ({ q, requireUser }) =>
      q(
        "SELECT track_id,phase_number FROM user_progress WHERE user_id=? AND completed=true",
        [requireUser().id],
      ),
    "get",
  );
  route("progress", async ({ body, requireUser, q }) => {
    const { id, n, done } = body;
    const uid = requireUser().id;
    const step = tracks.find((t) => t.id === id)?.steps[n - 1];
    const save = (run, key, index, value) =>
      run(
        "INSERT INTO user_progress(user_id,track_id,phase_number,completed) VALUES(?,?,?,?) " +
          (db.pg
            ? "ON CONFLICT(user_id,track_id,phase_number) DO UPDATE SET completed=EXCLUDED.completed"
            : "ON DUPLICATE KEY UPDATE completed=VALUES(completed)"),
        [uid, key, index, value],
      );
    if (body.checks !== undefined) {
      const checks = body.checks;
      const size =
        n === 0 && tracks.some((t) => t.id === id) ? 3 : step?.[2].length;
      if (
        !Number.isInteger(n) ||
        !size ||
        !Array.isArray(checks) ||
        checks.length !== size ||
        checks.some((v) => typeof v !== "boolean")
      )
        fail("Invalid checkpoint.");
      await db.transaction(async (run) => {
        if (n) await save(run, id, n, checks.every(Boolean));
        for (let i = 0; i < size; i++)
          await save(run, "cp:" + id, n * 100 + i + 1, checks[i]);
      });
      return { ok: true };
    }
    if (
      !Number.isInteger(n) ||
      !tracks.find((t) => t.id === id)?.steps[n - 1] ||
      typeof done !== "boolean"
    )
      fail("Unknown phase.");
    await db.transaction(async (run) => {
      await save(run, id, n, done);
      if (!done)
        await run(
          "UPDATE user_progress SET completed=false WHERE user_id=? AND track_id=? AND phase_number BETWEEN ? AND ?",
          [uid, "cp:" + id, n * 100 + 1, n * 100 + step[2].length],
        );
    });
    return { ok: true };
  });
  route("contact", async ({ body, q }) => {
    const name = clean(body.name, 100),
      message = clean(body.message, 5000);
    if (!name || !message) fail("Enter your name and message.");
    await q(
      "INSERT INTO contact_messages(name,email,subject,message) VALUES(?,?,?,?)",
      [
        name,
        emailOf(body.email),
        clean(body.subject, 200) || "General",
        message,
      ],
    );
    return { ok: true };
  });
  route(
    "admin",
    async ({ requireUser, q }) => {
      if (requireUser().role !== "admin") fail("Forbidden.", 403);
      return {
        users: await q(
          "SELECT full_name,email,role,created_at FROM users ORDER BY id DESC",
        ),
        messages: await q(
          "SELECT name,email,subject,message FROM contact_messages ORDER BY id DESC",
        ),
      };
    },
    "get",
  );
  app.use((e, req, res, next) => {
    const conflict = ["23505", "ER_DUP_ENTRY"].includes(e.code);
    res.status(e.publicStatus || (conflict ? 409 : 500)).json({
      ...(e.recovery ? { recovery: e.recovery } : {}),
      error: e.publicStatus
        ? e.message
        : conflict
          ? "Account already exists. Please sign in."
          : "Service unavailable. Please try again.",
    });
  });
  return app;
}
const pool = env.VERCEL_ENV === "preview" ? null : connect();
const app = createApp(pool && adapter(pool, postgres));
if (require.main === module)
  app.listen(port, () => console.log("DevPath on port " + port));
module.exports = app;
module.exports.createApp = createApp;
