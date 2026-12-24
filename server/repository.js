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

/**
 * Creates the tables that are missing and moves the first version of
 * cert_participants, where each row had its own name, e-mail and "attended",
 * to students, enrollments and roll call. Every step can run again.
 */
export async function migrateCertificates(pool) {
  for (const statement of schemaStatements()) await pool.query(statement);

  const [columns] = await pool.query("SHOW COLUMNS FROM cert_participants");
  const names = new Set(columns.map((column) => column.Field));
  if (!names.has("name")) return;
  if (!names.has("student_id")) {
    // The old columns stay, unused, so nothing is lost.
    await pool.query(
      `ALTER TABLE cert_participants
        MODIFY COLUMN name VARCHAR(120) NULL,
        ADD COLUMN student_id INT UNSIGNED NULL AFTER course_id,
        ADD COLUMN status ENUM('pending', 'enrolled', 'canceled', 'finished') NOT NULL DEFAULT 'enrolled' AFTER student_id,
        ADD CONSTRAINT fk_cert_participants_student FOREIGN KEY (student_id) REFERENCES cert_students (id)`,
    );
  }

  const [pending] = await pool.query(
    `SELECT p.id, p.name, p.email, p.attended, p.code, c.event_date
    FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
    WHERE p.student_id IS NULL ORDER BY p.id`,
  );
  const connection = pending.length > 0 ? await pool.getConnection() : null;
  try {
    for (const row of pending) {
      await connection.beginTransaction();
      const [[owner]] = await connection.query("SELECT id, name FROM cert_students WHERE email = ?", [row.email]);
      let studentId = owner?.name.toLowerCase() === row.name.toLowerCase() ? owner.id : null;
      if (!studentId) {
        // Two names with one e-mail: the second keeps its name, without the e-mail.
        const [inserted] = await connection.query("INSERT INTO cert_students (name, email) VALUES (?, ?)", [
          row.name,
          owner ? null : row.email,
        ]);
        studentId = inserted.insertId;
      }
      await connection.query("UPDATE cert_participants SET student_id = ?, status = ? WHERE id = ?", [
        studentId,
        row.code ? "finished" : "enrolled",
        row.id,
      ]);
      if (row.attended) {
        await connection.query("INSERT IGNORE INTO cert_attendance (participant_id, class_date, present) VALUES (?, ?, 1)", [
          row.id,
          row.event_date,
        ]);
      }
      await connection.commit();
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection?.release();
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
const PARTICIPANTS = `SELECT p.id, p.course_id, p.student_id, s.name, s.email, p.status, p.code, p.issued_at, p.revoked_at, p.emailed_at
  FROM cert_participants p JOIN cert_students s ON s.id = p.student_id`;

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
          (SELECT COUNT(*) FROM cert_participants p WHERE p.course_id = c.id AND p.status <> 'canceled') AS participants,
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
      return rows(`${PARTICIPANTS} WHERE p.course_id = ? ORDER BY s.name, p.id`, [courseId]);
    },

    async findParticipant(id) {
      const [participant] = await rows(`${PARTICIPANTS} WHERE p.id = ?`, [id]);
      return participant ?? null;
    },

    async findParticipantByCode(code) {
      const [participant] = await rows(`${PARTICIPANTS} WHERE p.code = ?`, [code]);
      return participant ?? null;
    },

    async insertParticipant(courseId, studentId, status) {
      await rows("INSERT INTO cert_participants (course_id, student_id, status) VALUES (?, ?, ?)", [courseId, studentId, status]);
    },

    async setStatus(id, status) {
      await rows("UPDATE cert_participants SET status = ? WHERE id = ?", [status, id]);
    },

    /** Removes an enrollment without a certificate, and its roll calls. */
    async deleteParticipant(id) {
      const result = await rows("DELETE FROM cert_participants WHERE id = ? AND code IS NULL", [id]);
      return result.affectedRows > 0;
    },

    // --- Roll call
    async listAttendance(courseId) {
      return rows(
        `SELECT a.class_date, a.participant_id, a.present
        FROM cert_attendance a JOIN cert_participants p ON p.id = a.participant_id
        WHERE p.course_id = ? ORDER BY a.class_date`,
        [courseId],
      );
    },

    async saveAttendance(date, entries) {
      const values = entries.flatMap(({ participantId, present }) => [participantId, date, present ? 1 : 0]);
      await rows(
        `INSERT INTO cert_attendance (participant_id, class_date, present) VALUES ${entries.map(() => "(?, ?, ?)").join(", ")}
        ON DUPLICATE KEY UPDATE present = VALUES(present)`,
        values,
      );
    },

    async deleteAttendance(courseId, date) {
      await rows(
        `DELETE FROM cert_attendance WHERE class_date = ?
          AND participant_id IN (SELECT id FROM cert_participants WHERE course_id = ?)`,
        [date, courseId],
      );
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

    // --- Students
    /** Every student with the courses they are in. */
    async listStudents() {
      const students = await rows(
        "SELECT id, name, email, password_hash IS NOT NULL AS has_password FROM cert_students ORDER BY name, id",
      );
      const enrollments = await rows(
        `SELECT p.student_id, p.status, c.id, c.name FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
        ORDER BY c.event_date DESC, c.id DESC`,
      );
      const byStudent = new Map(students.map((student) => [student.id, { ...student, courses: [] }]));
      for (const { student_id: studentId, ...course } of enrollments) byStudent.get(studentId)?.courses.push(course);
      return [...byStudent.values()];
    },

    async findStudent(id) {
      const [student] = await rows("SELECT id, name, email FROM cert_students WHERE id = ?", [id]);
      return student ?? null;
    },

    /** Includes the password hash: for the login. */
    async findStudentByEmail(email) {
      const [student] = await rows("SELECT id, name, email, password_hash FROM cert_students WHERE email = ?", [email]);
      return student ?? null;
    },

    async insertStudent({ name, email }) {
      const result = await rows("INSERT INTO cert_students (name, email) VALUES (?, ?)", [name, email]);
      return Number(result.insertId);
    },

    async updateStudent(id, { name, email }) {
      await rows("UPDATE cert_students SET name = ?, email = ? WHERE id = ?", [name, email, id]);
    },

    /** Removes a student who is in no course. */
    async deleteStudent(id) {
      const result = await rows(
        "DELETE FROM cert_students WHERE id = ? AND NOT EXISTS (SELECT 1 FROM cert_participants p WHERE p.student_id = ?)",
        [id, id],
      );
      return result.affectedRows > 0;
    },

    async setStudentPassword(id, passwordHash) {
      await rows("UPDATE cert_students SET password_hash = ? WHERE id = ?", [passwordHash, id]);
    },

    /** Ends the student's sessions and links. */
    async clearStudentAccess(id) {
      await rows("DELETE FROM cert_password_tokens WHERE student_id = ?", [id]);
      await rows("DELETE FROM cert_student_sessions WHERE student_id = ?", [id]);
    },

    async listStudentCourses(studentId) {
      return rows(
        `SELECT p.id, p.status, p.code, p.issued_at, p.revoked_at, c.name AS course, c.event_date, c.place, c.hours
        FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
        WHERE p.student_id = ? ORDER BY c.event_date DESC, p.id DESC`,
        [studentId],
      );
    },

    async savePasswordToken({ tokenHash, studentId, expiresAtMs }) {
      await rows("INSERT INTO cert_password_tokens (token_hash, student_id, expires_at_ms) VALUES (?, ?, ?)", [
        tokenHash,
        studentId,
        expiresAtMs,
      ]);
    },

    /** Uses up the link: only the request that deletes it gets the student. */
    async takePasswordToken(tokenHash, nowMs) {
      const [token] = await rows("SELECT student_id FROM cert_password_tokens WHERE token_hash = ? AND expires_at_ms > ?", [
        tokenHash,
        nowMs,
      ]);
      if (!token) return null;
      const result = await rows("DELETE FROM cert_password_tokens WHERE token_hash = ?", [tokenHash]);
      return result.affectedRows > 0 ? token.student_id : null;
    },

    async createStudentSession({ idHash, studentId, expiresAtMs }) {
      await rows("INSERT INTO cert_student_sessions (id_hash, student_id, expires_at_ms) VALUES (?, ?, ?)", [
        idHash,
        studentId,
        expiresAtMs,
      ]);
    },

    async findStudentSession(idHash, nowMs) {
      const [student] = await rows(
        `SELECT s.id, s.name, s.email FROM cert_student_sessions x JOIN cert_students s ON s.id = x.student_id
        WHERE x.id_hash = ? AND x.expires_at_ms > ?`,
        [idHash, nowMs],
      );
      return student ?? null;
    },

    async deleteStudentSession(idHash) {
      await rows("DELETE FROM cert_student_sessions WHERE id_hash = ?", [idHash]);
    },

    async deleteExpiredStudentAccess(nowMs) {
      await rows("DELETE FROM cert_password_tokens WHERE expires_at_ms <= ?", [nowMs]);
      await rows("DELETE FROM cert_student_sessions WHERE expires_at_ms <= ?", [nowMs]);
    },
  };
}
