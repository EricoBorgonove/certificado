import mysql from "mysql2/promise";

const OFFSET_PATTERN = /^[+-](?:0\d|1[0-4]):[0-5]\d$/;

/**
 * Reads the database settings (DB_HOST, DB_PORT, DB_NAME, DB_USER,
 * DB_PASSWORD, DB_TIMEZONE). `configured` is false while DB_NAME or DB_USER
 * is missing: validation and the admin then answer with an error.
 */
export function readDbConfig(env = process.env) {
  const timezone = env.DB_TIMEZONE || "-03:00";
  if (!OFFSET_PATTERN.test(timezone)) {
    throw new Error("DB_TIMEZONE deve ser um deslocamento como -03:00");
  }
  const config = {
    host: env.DB_HOST || "localhost",
    port: Number(env.DB_PORT || 3306),
    database: env.DB_NAME || "",
    user: env.DB_USER || "",
    password: env.DB_PASSWORD || "",
    // Dates are stored without a zone and read as Brasília time, as the
    // site does. The same offset is used for MySQL NOW() and defaults.
    timezone,
  };
  return { ...config, configured: Boolean(config.database && config.user) };
}

/** Pool with prepared statements; dates come back as "YYYY-MM-DD HH:MM:SS". */
export function createPool(config) {
  const pool = mysql.createPool({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    charset: "utf8mb4_unicode_ci",
    dateStrings: true,
    timezone: config.timezone,
    connectionLimit: 5,
    waitForConnections: true,
    enableKeepAlive: true,
    connectTimeout: 10_000,
  });
  // TIMESTAMP defaults and NOW() follow the session zone.
  pool.pool.on("connection", (connection) => {
    connection.query("SET time_zone = ?", [config.timezone]);
  });
  return pool;
}

/**
 * Login. The users and sessions are the site's (tables admin_users and
 * admin_sessions, created by the site): same user name and password. The
 * tickets (admin_tickets) are how the site's panel opens this one.
 */
export function createAuthRepository(pool) {
  async function rows(sql, params = []) {
    const [result] = await pool.execute(sql, params);
    return result;
  }

  return {
    async findUserByUsername(username) {
      const [user] = await rows(
        "SELECT id, username, display_name, password_hash, is_active FROM admin_users WHERE username = ? LIMIT 1",
        [username],
      );
      return user ?? null;
    },

    /** The user of a ticket of the site, or null. It works once, even with requests at the same time. */
    async takeTicket(idHash, nowMs) {
      const [ticket] = await rows(
        `SELECT t.user_id FROM admin_tickets t JOIN admin_users u ON u.id = t.user_id
        WHERE t.id_hash = ? AND t.system_name = 'certificados' AND t.expires_at_ms > ? AND u.is_active = 1`,
        [idHash, nowMs],
      );
      if (!ticket) return null;
      const { affectedRows } = await rows("DELETE FROM admin_tickets WHERE id_hash = ?", [idHash]);
      return affectedRows === 1 ? Number(ticket.user_id) : null;
    },

    async createSession({ idHash, userId, csrfToken, createdAtMs, expiresAtMs }) {
      await rows(
        `INSERT INTO admin_sessions (id_hash, user_id, csrf_token, created_at_ms, last_seen_ms, expires_at_ms)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [idHash, userId, csrfToken, createdAtMs, createdAtMs, expiresAtMs],
      );
    },

    async findSession(idHash) {
      const [session] = await rows(
        `SELECT s.id_hash, s.user_id, s.csrf_token, s.created_at_ms, s.last_seen_ms, s.expires_at_ms,
          u.username, u.display_name, u.is_active
        FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
        WHERE s.id_hash = ? LIMIT 1`,
        [idHash],
      );
      if (!session) return null;
      return {
        ...session,
        created_at_ms: Number(session.created_at_ms),
        last_seen_ms: Number(session.last_seen_ms),
        expires_at_ms: Number(session.expires_at_ms),
      };
    },

    async touchSession(idHash, lastSeenMs) {
      await rows("UPDATE admin_sessions SET last_seen_ms = ? WHERE id_hash = ?", [lastSeenMs, idHash]);
    },

    async deleteSession(idHash) {
      await rows("DELETE FROM admin_sessions WHERE id_hash = ?", [idHash]);
    },

    async deleteExpiredSessions({ nowMs, idleCutoffMs }) {
      await rows("DELETE FROM admin_sessions WHERE expires_at_ms <= ? OR last_seen_ms <= ?", [nowMs, idleCutoffMs]);
    },
  };
}

/** Stand-in used while DB_NAME/DB_USER are not set: every call fails. */
export function unavailableRepository() {
  return new Proxy(
    {},
    {
      // "then" stays undefined so the object is not mistaken for a promise.
      get: (target, name) =>
        name === "then"
          ? undefined
          : async () => {
              throw new Error("DB_CONFIG_INCOMPLETA");
            },
    },
  );
}
