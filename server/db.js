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
 * admin_sessions, created by the site): same user name and password.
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

    /** Two-step verification of the user, or null. Without the table nobody has turned it on. */
    async findTwoFactor(userId) {
      try {
        const [factor] = await rows("SELECT secret, enabled_at_ms, last_step, recovery_hashes FROM admin_two_factor WHERE user_id = ?", [userId]);
        return factor ? { ...factor, recovery_hashes: factor.recovery_hashes.split(",").filter(Boolean) } : null;
      } catch (error) {
        if (error?.code === "ER_NO_SUCH_TABLE") return null;
        throw error;
      }
    },

    /** False when this code, or a later one, was already used. */
    async useTwoFactorStep(userId, step) {
      const result = await rows("UPDATE admin_two_factor SET last_step = ? WHERE user_id = ? AND last_step < ?", [step, userId, step]);
      return result.affectedRows === 1;
    },

    /** False when another login used a code meanwhile. */
    async replaceRecoveryHashes(userId, current, next) {
      const result = await rows("UPDATE admin_two_factor SET recovery_hashes = ? WHERE user_id = ? AND recovery_hashes = ?", [
        next.join(","),
        userId,
        current.join(","),
      ]);
      return result.affectedRows === 1;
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
