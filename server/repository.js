import fs from "node:fs";

const SCHEMA = new URL("./schema.sql", import.meta.url);

/** Splits the schema file into statements (it has no ";" inside strings). */
export function schemaStatements() {
  return fs
    .readFileSync(SCHEMA, "utf8")
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((statement) => statement.trim())
    .filter(Boolean);
}

// Columns added after the first release, for tables that already exist.
const ADDED_COLUMNS = [
  ["cert_participants", "email", "VARCHAR(254) NULL AFTER name"],
  ["cert_participants", "emailed_at", "DATETIME NULL AFTER revoked_at"],
];

/** Creates the certificate tables and columns that are missing. */
export async function migrateCertificates(pool) {
  for (const statement of schemaStatements()) await pool.query(statement);
  for (const [table, column, definition] of ADDED_COLUMNS) {
    const [found] = await pool.query(`SHOW COLUMNS FROM ${table} LIKE ?`, [column]);
    if (found.length === 0) await pool.query(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

export const COURSE_FIELDS = [
  "name",
  "completion_text",
  "event_date",
  "place",
  "hours",
  "content",
  "instructor_name",
  "instructor_role",
  "code_prefix",
];

const COURSE_COLUMNS = `c.id, ${COURSE_FIELDS.map((field) => `c.${field}`).join(", ")}`;
const PARTICIPANT_COLUMNS = "id, course_id, name, email, attended, code, issued_at, revoked_at, emailed_at";

/**
 * Every query of the certificates app. tests/memoryRepository.mjs
 * implements the same interface.
 */
export function createCertificateRepository(pool) {
  async function rows(sql, params = []) {
    const [result] = await pool.execute(sql, params);
    return result;
  }

  return {
    async listCourses() {
      return rows(
        `SELECT ${COURSE_COLUMNS}, c.signature IS NOT NULL AS has_signature,
          (SELECT COUNT(*) FROM cert_participants p WHERE p.course_id = c.id) AS participants,
          (SELECT COUNT(*) FROM cert_participants p WHERE p.course_id = c.id AND p.code IS NOT NULL) AS issued
        FROM cert_courses c ORDER BY c.event_date DESC, c.id DESC`,
      );
    },

    async findCourse(id) {
      const [course] = await rows(`SELECT ${COURSE_COLUMNS}, c.signature FROM cert_courses c WHERE c.id = ?`, [id]);
      return course ?? null;
    },

    async insertCourse(course) {
      const result = await rows(
        `INSERT INTO cert_courses (${COURSE_FIELDS.join(", ")}) VALUES (${COURSE_FIELDS.map(() => "?").join(", ")})`,
        COURSE_FIELDS.map((field) => course[field]),
      );
      return Number(result.insertId);
    },

    async updateCourse(id, course) {
      await rows(`UPDATE cert_courses SET ${COURSE_FIELDS.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`, [
        ...COURSE_FIELDS.map((field) => course[field]),
        id,
      ]);
    },

    async setSignature(id, signature) {
      await rows("UPDATE cert_courses SET signature = ? WHERE id = ?", [signature, id]);
    },

    async listParticipants(courseId) {
      return rows(`SELECT ${PARTICIPANT_COLUMNS} FROM cert_participants WHERE course_id = ? ORDER BY name, id`, [
        courseId,
      ]);
    },

    async findParticipant(id) {
      const [participant] = await rows(`SELECT ${PARTICIPANT_COLUMNS} FROM cert_participants WHERE id = ?`, [id]);
      return participant ?? null;
    },

    async findParticipantByCode(code) {
      const [participant] = await rows(`SELECT ${PARTICIPANT_COLUMNS} FROM cert_participants WHERE code = ?`, [code]);
      return participant ?? null;
    },

    async insertParticipant(courseId, { name, email }) {
      await rows("INSERT INTO cert_participants (course_id, name, email) VALUES (?, ?, ?)", [courseId, name, email]);
    },

    async updateParticipant(id, { name, email, attended }) {
      await rows("UPDATE cert_participants SET name = ?, email = ?, attended = ? WHERE id = ?", [name, email, attended ? 1 : 0, id]);
    },

    /** Removes a participant without a certificate. */
    async deleteParticipant(id) {
      const result = await rows("DELETE FROM cert_participants WHERE id = ? AND code IS NULL", [id]);
      return result.affectedRows > 0;
    },

    /** Never replaces a code: an issued certificate keeps it for good. */
    async issue(id, { code, issuedAt }) {
      const result = await rows("UPDATE cert_participants SET code = ?, issued_at = ? WHERE id = ? AND code IS NULL", [
        code,
        issuedAt,
        id,
      ]);
      return result.affectedRows > 0;
    },

    async setEmailed(id, emailedAt) {
      await rows("UPDATE cert_participants SET emailed_at = ? WHERE id = ?", [emailedAt, id]);
    },

    async setRevoked(id, revokedAt) {
      await rows("UPDATE cert_participants SET revoked_at = ? WHERE id = ?", [revokedAt, id]);
    },

    // --- Student area
    async hasStudent(email) {
      const found = await rows("SELECT id FROM cert_participants WHERE email = ? COLLATE utf8mb4_bin LIMIT 1", [email]);
      return found.length > 0;
    },

    /** The student's courses, the most recent first, with or without a certificate. */
    async listStudentCourses(email) {
      return rows(
        `SELECT p.id, p.name, p.code, p.issued_at, p.revoked_at, c.name AS course, c.event_date, c.place, c.hours
        FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
        WHERE p.email = ? COLLATE utf8mb4_bin ORDER BY c.event_date DESC, p.id DESC`,
        [email],
      );
    },

    /** A new code replaces the previous one. */
    async saveLoginCode({ email, codeHash, expiresAtMs }) {
      await rows("REPLACE INTO cert_login_codes (email, code_hash, attempts, expires_at_ms) VALUES (?, ?, 0, ?)", [
        email,
        codeHash,
        expiresAtMs,
      ]);
    },

    /** Uses up one attempt and returns the hash, or null when there is no code to try. */
    async takeLoginAttempt({ email, nowMs, maxAttempts }) {
      const result = await rows(
        "UPDATE cert_login_codes SET attempts = attempts + 1 WHERE email = ? AND attempts < ? AND expires_at_ms > ?",
        [email, maxAttempts, nowMs],
      );
      if (result.affectedRows === 0) return null;
      const [login] = await rows("SELECT code_hash FROM cert_login_codes WHERE email = ?", [email]);
      return login?.code_hash ?? null;
    },

    async deleteLoginCode(email) {
      const result = await rows("DELETE FROM cert_login_codes WHERE email = ?", [email]);
      return result.affectedRows > 0;
    },

    async createStudentSession({ idHash, email, expiresAtMs }) {
      await rows("INSERT INTO cert_student_sessions (id_hash, email, expires_at_ms) VALUES (?, ?, ?)", [
        idHash,
        email,
        expiresAtMs,
      ]);
    },

    /** The e-mail of a live session, or null. */
    async findStudentSession(idHash, nowMs) {
      const [session] = await rows("SELECT email FROM cert_student_sessions WHERE id_hash = ? AND expires_at_ms > ?", [
        idHash,
        nowMs,
      ]);
      return session?.email ?? null;
    },

    async deleteStudentSession(idHash) {
      await rows("DELETE FROM cert_student_sessions WHERE id_hash = ?", [idHash]);
    },

    async deleteExpiredStudentLogins(nowMs) {
      await rows("DELETE FROM cert_login_codes WHERE expires_at_ms <= ?", [nowMs]);
      await rows("DELETE FROM cert_student_sessions WHERE expires_at_ms <= ?", [nowMs]);
    },
  };
}
