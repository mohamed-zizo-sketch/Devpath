const env = process.env;
const connectionString =
  env.POSTGRES_URL ||
  env.DATABASE_URL ||
  env.STORAGE_URL ||
  env.POSTGRES_PRISMA_URL ||
  env.POSTGRES_URL_NON_POOLING;
const postgres = !!(connectionString || env.PGHOST || env.POSTGRES_HOST);
function connect() {
  if (postgres)
    return new (require("pg").Pool)({
      connectionString,
      host: env.PGHOST || env.POSTGRES_HOST,
      user: env.PGUSER || env.POSTGRES_USER,
      password: env.PGPASSWORD || env.POSTGRES_PASSWORD,
      database: env.PGDATABASE || env.POSTGRES_DATABASE || "devpath_db",
      port: Number(env.PGPORT || env.POSTGRES_PORT || 5432),
      ssl: env.DB_LOCAL === "true" ? false : { rejectUnauthorized: true },
      max: 4,
    });
  if (env.DB_HOST)
    return require("mysql2/promise").createPool({
      host: env.DB_HOST,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME || "devpath_db",
      port: Number(env.DB_PORT || 3306),
      connectionLimit: 4,
      ssl: env.DB_LOCAL === "true" ? undefined : { rejectUnauthorized: true },
    });
}
function adapter(pool, pg) {
  async function query(sql, args = [], db = pool) {
    if (!pg) return (await db.execute(sql, args))[0];
    let i = 0;
    const result = await db.query(
      sql.replace(/\?/g, () => "$" + ++i),
      args,
    );
    return result.rows;
  }
  async function transaction(fn) {
    const db = pg ? await pool.connect() : await pool.getConnection();
    try {
      await db.query("BEGIN");
      const value = await fn((s, a) => query(s, a, db));
      await db.query("COMMIT");
      return value;
    } catch (e) {
      await db.query("ROLLBACK");
      throw e;
    } finally {
      db.release();
    }
  }
  return { pg, query, transaction };
}
module.exports = { adapter, connect, postgres };
