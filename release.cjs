// Vercel build gate. Never copy production data into logs or build artifacts.
const fs = require("node:fs");
const { connect, postgres } = require("./db");
async function prepare(client) {
  await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ");
  try {
    await client.query("SET LOCAL lock_timeout='4s'");
    await client.query("SET LOCAL statement_timeout='30s'");
    const snapshot = async () =>
      (
        await client.query(`
    SELECT (SELECT count(id) FROM users) AS accounts,
           (SELECT count(id) FROM user_progress) AS progress,
           (SELECT count(id) FROM user_progress WHERE completed=true) AS finished,
           (SELECT count(id) FROM contact_messages) AS messages,
           (SELECT md5(string_agg(md5(row_to_json(u)::text),'' ORDER BY u.id)) FROM users u) AS account_rows,
           (SELECT md5(string_agg(md5(row_to_json(p)::text),'' ORDER BY p.id)) FROM user_progress p) AS progress_rows,
           (SELECT md5(string_agg(md5(row_to_json(m)::text),'' ORDER BY m.id)) FROM contact_messages m) AS message_rows`)
      ).rows[0];
    const before = await snapshot();
    if (!Number(before.accounts)) throw Error("Missing account baseline");
    await client.query(
      "SELECT id,full_name,email,password_hash,role,is_verified,created_at,reset_token,reset_expires FROM users LIMIT 0",
    );
    await client.query(
      "SELECT user_id,track_id,phase_number,completed FROM user_progress LIMIT 0",
    );
    await client.query(
      "SELECT id,name,email,subject,message FROM contact_messages LIMIT 0",
    );
    // Add just the two missing tables. Do not execute legacy schema files or seeds.
    await client.query(
      "CREATE TABLE IF NOT EXISTS dp_google(subject VARCHAR(255) PRIMARY KEY,user_id INT NOT NULL UNIQUE REFERENCES users(id))",
    );
    await client.query(
      "CREATE TABLE IF NOT EXISTS dp_tokens(digest VARCHAR(64) PRIMARY KEY,purpose VARCHAR(16) NOT NULL,user_id INT REFERENCES users(id),email VARCHAR(150),expires BIGINT NOT NULL)",
    );
    await client.query(
      "SELECT digest,purpose,user_id,email,expires FROM dp_tokens LIMIT 0",
    );
    await client.query("SELECT user_id,subject FROM dp_google LIMIT 0");
    if (JSON.stringify(before) !== JSON.stringify(await snapshot()))
      throw Error("Data check failed");
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  }
}
async function build() {
  for (const f of [
    "public/index.html",
    "public/portfolio/index.html",
    "public/app.js",
    "public/access.js",
    "public/access.css",
    "public/access-header.jpg",
    "access-email.js",
    "public/data.js",
    "public/projects.js",
  ])
    fs.accessSync(f);
  const tracks = require("./public/catalog");
  if (tracks.length !== 32 || tracks.some((t) => !t.steps.length))
    throw Error("Invalid catalog");
  if (process.env.VERCEL_ENV === "preview") {
    // Preview uses only the temporary in-memory database created by the test suite.
    const { execFileSync } = require("node:child_process");
    execFileSync(process.execPath, ["--test", "test/auth.test.js"], {
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        TEMP: process.env.TEMP,
      },
      stdio: "inherit",
    });
    return;
  }
  if (process.env.VERCEL_ENV !== "production" || !postgres)
    throw Error("Production PostgreSQL required");
  const pool = connect();
  try {
    const client = await pool.connect();
    try {
      await prepare(client);
    } finally {
      client.release();
    }
    console.log(
      "Existing account, progress and message counts and row checksums preserved. Schema ready.",
    );
  } finally {
    await pool.end();
  }
}
if (require.main === module)
  build().catch((e) => {
    console.error("Release check failed", e.code || "validation");
    process.exitCode = 1;
  });
module.exports = { prepare };
