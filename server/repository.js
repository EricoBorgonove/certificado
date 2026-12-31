import fs from "node:fs";
import { PROFILE_FIELDS } from "../shared/profile.js";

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

// Columns of cert_students besides id, name, e-mail and password.
const STUDENT_COLUMNS = {
  // waiting: signed up alone and needs the admin's approval.
  approval: "ENUM('approved', 'waiting') NOT NULL DEFAULT 'approved'",
  // When the student agreed to the use of the data.
  accepted_at: "DATETIME NULL",
  // Whether the student wants news about other courses, and when they answered. NULL: not asked yet.
  news: "TINYINT(1) NULL",
  news_at: "DATETIME NULL",
  cpf: "CHAR(11) NULL",
  birth_date: "DATE NULL",
  phone: "VARCHAR(11) NULL",
  phone2: "VARCHAR(11) NULL",
  zip: "CHAR(8) NULL",
  street: "VARCHAR(160) NULL",
  number: "VARCHAR(20) NULL",
  complement: "VARCHAR(80) NULL",
  district: "VARCHAR(80) NULL",
  city: "VARCHAR(80) NULL",
  state: "CHAR(2) NULL",
  institution: "VARCHAR(120) NULL",
  study: "VARCHAR(120) NULL",
  food_restriction: "VARCHAR(200) NULL",
};

// The sign-up page of a course.
const COURSE_SIGNUP_COLUMNS = {
  signup_open: "TINYINT(1) NOT NULL DEFAULT 0",
  schedule: "VARCHAR(160) NOT NULL DEFAULT ''",
  address: "VARCHAR(200) NOT NULL DEFAULT ''",
  price: "VARCHAR(120) NOT NULL DEFAULT ''",
  signup_note: "VARCHAR(300) NOT NULL DEFAULT ''",
};

const COURSE_CONTENT_COLUMNS = {
  // Only materials and text: no dates, roll call or certificate.
  self_paced: "TINYINT(1) NOT NULL DEFAULT 0",
  // Unused since the content has sections: moveContentToSections() empties it.
  text: "MEDIUMTEXT NULL",
};

const MATERIAL_COLUMNS = {
  // NULL only until moveContentToSections() runs.
  section_id: "INT UNSIGNED NULL",
  position: "INT UNSIGNED NOT NULL DEFAULT 0",
  hidden: "TINYINT(1) NOT NULL DEFAULT 0",
  // Markdown, when it is neither a link nor a file. Read on its own (findText): it may be long.
  text: "MEDIUMTEXT NULL",
  // Plain text shown with a video, a link or a file.
  description: "VARCHAR(1000) NOT NULL DEFAULT ''",
  // The material of another course shown here. Its title and content are read from there;
  // only the section, the order and "hidden" are of this row.
  linked_id: "INT UNSIGNED NULL",
};

const COURSE_HOME_COLUMNS = {
  // Kept out of the site's home page by the admin.
  hidden: "TINYINT(1) NOT NULL DEFAULT 0",
};

const TOKEN_COLUMNS = {
  // The course chosen on the sign-up page: whoever uses the code enters it.
  course_id: "INT UNSIGNED NULL",
  // Set on the codes that confirm a new e-mail: those never create a password.
  new_email: "VARCHAR(254) NULL",
  // The answer about the news given in the sign-up of a self-paced course, with the use of the data
  // authorized. It only reaches the student when the code is used, which proves whose e-mail it is.
  news: "TINYINT(1) NULL",
};

async function addColumns(pool, table, wanted) {
  const [columns] = await pool.query(`SHOW COLUMNS FROM ${table}`);
  const existing = new Set(columns.map((column) => column.Field));
  const missing = Object.entries(wanted).filter(([name]) => !existing.has(name));
  if (missing.length === 0) return;
  await pool.query(`ALTER TABLE ${table} ${missing.map(([name, type]) => `ADD COLUMN ${name} ${type}`).join(", ")}`);
}

/**
 * Creates the tables that are missing and moves the first version of
 * cert_participants, where each row had its own name, e-mail and "attended",
 * to students, enrollments and roll call. Every step can run again.
 */
export async function migrateCertificates(pool) {
  for (const statement of schemaStatements()) await pool.query(statement);
  await addColumns(pool, "cert_students", STUDENT_COLUMNS);
  await addColumns(pool, "cert_courses", { ...COURSE_SIGNUP_COLUMNS, ...COURSE_HOME_COLUMNS, ...COURSE_CONTENT_COLUMNS });
  await allowCoursesWithoutDate(pool);
  await addColumns(pool, "cert_password_tokens", TOKEN_COLUMNS);
  await addColumns(pool, "cert_materials", MATERIAL_COLUMNS);

  await migrateParticipants(pool);
  await fillCourseDays(pool);
  await moveContentToSections(pool);
}

/** Courses older than the sections: the text and the materials go to one section, with the text first. */
async function moveContentToSections(pool) {
  const [courses] = await pool.query(
    `SELECT id, text FROM cert_courses c
    WHERE text IS NOT NULL OR EXISTS (SELECT 1 FROM cert_materials m WHERE m.course_id = c.id AND m.section_id IS NULL)`,
  );
  if (courses.length === 0) return;
  const connection = await pool.getConnection();
  try {
    for (const { id, text } of courses) {
      await connection.beginTransaction();
      const [{ insertId }] = await connection.query("INSERT INTO cert_sections (course_id, title) VALUES (?, 'Conteúdo')", [id]);
      await connection.query("UPDATE cert_materials SET section_id = ?, position = 1 WHERE course_id = ? AND section_id IS NULL", [insertId, id]);
      if (text) await connection.query("INSERT INTO cert_materials (course_id, section_id, title, text) VALUES (?, ?, 'Texto do curso', ?)", [id, insertId, text]);
      await connection.query("UPDATE cert_courses SET text = NULL WHERE id = ?", [id]);
      await connection.commit();
    }
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

/** event_date is NULL in the self-paced courses. */
async function allowCoursesWithoutDate(pool) {
  const [[column]] = await pool.query("SHOW COLUMNS FROM cert_courses LIKE 'event_date'");
  if (column.Null === "NO") await pool.query("ALTER TABLE cert_courses MODIFY COLUMN event_date DATE NULL");
}

/** Courses older than cert_course_days: the course date and the days that have a roll call. */
async function fillCourseDays(pool) {
  await pool.query(
    `INSERT INTO cert_course_days (course_id, class_date)
    SELECT known.course_id, known.class_date FROM (
      SELECT id AS course_id, event_date AS class_date FROM cert_courses WHERE event_date IS NOT NULL
      UNION
      SELECT p.course_id, a.class_date FROM cert_attendance a JOIN cert_participants p ON p.id = a.participant_id
    ) known
    WHERE NOT EXISTS (SELECT 1 FROM cert_course_days d WHERE d.course_id = known.course_id)`,
  );
}

async function migrateParticipants(pool) {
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

const SIGNUP_FIELDS = Object.keys(COURSE_SIGNUP_COLUMNS);
const END_DATE = "COALESCE((SELECT MAX(d.class_date) FROM cert_course_days d WHERE d.course_id = c.id), c.event_date) AS end_date";
const COURSE_COLUMNS = `c.id, ${END_DATE}, ${[...COURSE_FIELDS, ...SIGNUP_FIELDS, "hidden", "self_paced"].map((field) => `c.${field}`).join(", ")}`;
// Size of each stored part of a file.
const CHUNK_BYTES = 512 * 1024;
// o has the content: the material itself or, when it is linked, the one of the other course.
const MATERIAL = `SELECT m.id, m.course_id, m.section_id, o.title, o.url, o.file_name, o.file_size, o.description, o.text IS NOT NULL AS is_text, m.hidden,
  s.hidden AS section_hidden, (SELECT COUNT(*) FROM cert_materials u WHERE u.id = o.id OR u.linked_id = o.id) AS uses
  FROM cert_materials m JOIN cert_sections s ON s.id = m.section_id JOIN cert_materials o ON o.id = COALESCE(m.linked_id, m.id)`;
const CONTENT_FIELDS = ["title", "url", "file_name", "file_size", "text", "description"];
const VISIBLE_MATERIALS = "cert_materials m JOIN cert_sections s ON s.id = m.section_id AND NOT s.hidden AND NOT m.hidden";
const SECTION = "SELECT id, course_id, title, hidden FROM cert_sections";
const PROFILE_KEYS = PROFILE_FIELDS.map((field) => field.key);
const STUDENT = `SELECT id, name, email, password_hash IS NOT NULL AS has_password, approval, accepted_at, news, ${PROFILE_KEYS.join(", ")}
  FROM cert_students`;
const PARTICIPANTS = `SELECT p.id, p.course_id, p.student_id, s.name, s.email, s.password_hash IS NOT NULL AS has_password,
  p.status, p.code, p.issued_at, p.revoked_at, p.emailed_at, r.sent_at AS receipt_at
  FROM cert_participants p JOIN cert_students s ON s.id = p.student_id LEFT JOIN cert_receipts r ON r.participant_id = p.id`;

/**
 * Every query of the certificates app. tests/memoryRepository.mjs
 * implements the same interface.
 */
export function createCertificateRepository(pool) {
  async function rows(sql, params = []) {
    const [result] = await pool.execute(sql, params);
    return result;
  }

  async function transaction(work) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await work(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  async function saveDays(connection, courseId, days) {
    await connection.execute("DELETE FROM cert_course_days WHERE course_id = ?", [courseId]);
    for (const { date, start, end } of days) {
      await connection.execute("INSERT INTO cert_course_days (course_id, class_date, start_time, end_time) VALUES (?, ?, ?, ?)", [courseId, date, start, end]);
    }
  }

  /** At the end of its section. */
  async function insertMaterial(connection, { id: sectionId, course_id: courseId }, material) {
    const fields = Object.keys(material);
    const [[last]] = await connection.execute("SELECT COALESCE(MAX(position), 0) AS position FROM cert_materials WHERE section_id = ?", [sectionId]);
    const [{ insertId }] = await connection.execute(
      `INSERT INTO cert_materials (course_id, section_id, position, ${fields.join(", ")}) VALUES (?, ?, ?, ${fields.map(() => "?").join(", ")})`,
      [courseId, sectionId, Number(last.position) + 1, ...Object.values(material)],
    );
    return Number(insertId);
  }

  /** The material with the content of this one: itself, unless it is linked. */
  async function sourceOf(id) {
    const [material] = await rows("SELECT COALESCE(linked_id, id) AS source FROM cert_materials WHERE id = ?", [id]);
    return material?.source ?? id;
  }

  /**
   * Before deleting the materials of a course, of a section or a single one ("id"): what
   * other courses link to passes, with its content, to the first of them.
   */
  async function handOver(connection, column, id) {
    const [linked] = await connection.execute(
      `SELECT o.id AS source, MIN(u.id) AS heir FROM cert_materials o JOIN cert_materials u ON u.linked_id = o.id
      WHERE o.${column} = ? AND u.${column} <> ? GROUP BY o.id`,
      [id, id],
    );
    for (const { source, heir } of linked) {
      await connection.execute(
        `UPDATE cert_materials h JOIN cert_materials o ON o.id = ? SET ${CONTENT_FIELDS.map((field) => `h.${field} = o.${field}`).join(", ")}, h.linked_id = NULL WHERE h.id = ?`,
        [source, heir],
      );
      await connection.execute("UPDATE cert_material_chunks SET material_id = ? WHERE material_id = ?", [heir, source]);
      await connection.execute("UPDATE cert_materials SET linked_id = ? WHERE linked_id = ?", [heir, source]);
    }
  }

  async function saveOrder(table, ids) {
    await transaction(async (connection) => {
      for (const [index, id] of ids.entries()) await connection.execute(`UPDATE ${table} SET position = ? WHERE id = ?`, [index + 1, id]);
    });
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

    /** For the public page: without the signature. */
    async findSignupCourse(id) {
      const [course] = await rows(`SELECT ${COURSE_COLUMNS} FROM cert_courses c WHERE c.id = ?`, [id]);
      return course ?? null;
    },

    async updateSignup(id, signup) {
      await rows(`UPDATE cert_courses SET ${SIGNUP_FIELDS.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`, [
        ...SIGNUP_FIELDS.map((field) => signup[field]),
        id,
      ]);
    },

    async setHidden(id, hidden) {
      await rows("UPDATE cert_courses SET hidden = ? WHERE id = ?", [hidden ? 1 : 0, id]);
    },

    /** Every class day, in order: [{ date, start, end }]. */
    async listCourseDays(courseId) {
      return rows("SELECT class_date AS date, start_time AS start, end_time AS end FROM cert_course_days WHERE course_id = ? ORDER BY class_date", [courseId]);
    },

    async insertCourse({ days, ...course }) {
      const fields = [...COURSE_FIELDS, "self_paced"];
      return transaction(async (connection) => {
        const [{ insertId }] = await connection.execute(
          `INSERT INTO cert_courses (${fields.join(", ")}) VALUES (${fields.map(() => "?").join(", ")})`,
          fields.map((field) => course[field]),
        );
        await saveDays(connection, insertId, days);
        return Number(insertId);
      });
    },

    /**
     * A course written in server/courses, with its sections and texts and the sign-up closed. Only once
     * for each slug, all of it or nothing: false when it was added before, even if deleted since.
     */
    async insertReadyCourse(slug, course, sections) {
      const fields = [...COURSE_FIELDS, "self_paced"];
      return transaction(async (connection) => {
        const [{ affectedRows }] = await connection.execute("INSERT IGNORE INTO cert_ready_courses (slug) VALUES (?)", [slug]);
        if (affectedRows === 0) return false;
        const [{ insertId: courseId }] = await connection.execute(
          `INSERT INTO cert_courses (${fields.join(", ")}) VALUES (${fields.map(() => "?").join(", ")})`,
          fields.map((field) => course[field]),
        );
        for (const [index, { title, texts }] of sections.entries()) {
          const [{ insertId: id }] = await connection.execute("INSERT INTO cert_sections (course_id, title, position) VALUES (?, ?, ?)", [courseId, title, index + 1]);
          for (const text of texts) await insertMaterial(connection, { id, course_id: courseId }, text);
        }
        return true;
      });
    },

    /**
     * Adds text to the end of lessons of a ready course and, after each, the page with the answers. Only
     * once for each key, all or nothing. What the admin wrote stays: the course gets the new name only if
     * it still has the old one. Returns the titles that are no longer in the course.
     */
    async extendReadyCourse(slug, key, { oldName, name, lessons }) {
      return transaction(async (connection) => {
        const [{ affectedRows }] = await connection.execute("INSERT IGNORE INTO cert_ready_courses (slug) VALUES (?)", [key]);
        if (affectedRows === 0) return [];
        // The course and its row were created together. A clone is newer, and a deleted course is not replaced by it.
        const [[course]] = await connection.execute(
          `SELECT c.id FROM cert_courses c JOIN cert_ready_courses r ON r.slug = ?
          WHERE c.self_paced = 1 AND ABS(TIMESTAMPDIFF(SECOND, r.added_at, c.created_at)) <= 5 ORDER BY c.id LIMIT 1`,
          [slug],
        );
        if (!course) return [];
        await connection.execute("UPDATE cert_courses SET name = ? WHERE id = ? AND name = ?", [name, course.id, oldName]);
        const missing = [];
        for (const { title, text, answers } of lessons) {
          const [[lesson]] = await connection.execute(
            "SELECT id, section_id, position, hidden FROM cert_materials WHERE course_id = ? AND title = ? AND text IS NOT NULL ORDER BY id LIMIT 1",
            [course.id, title],
          );
          if (!lesson) {
            missing.push(title);
            continue;
          }
          await connection.execute("UPDATE cert_materials SET text = CONCAT(text, ?) WHERE id = ?", [`\n\n${text}`, lesson.id]);
          if (!answers) continue;
          const position = Number(lesson.position) + 1;
          await connection.execute("UPDATE cert_materials SET position = position + 1 WHERE section_id = ? AND position >= ?", [lesson.section_id, position]);
          await connection.execute("INSERT INTO cert_materials (course_id, section_id, position, title, text, hidden) VALUES (?, ?, ?, ?, ?, ?)", [
            course.id,
            lesson.section_id,
            position,
            answers.title,
            answers.text,
            lesson.hidden,
          ]);
        }
        return missing;
      });
    },

    /**
     * A new course with the data, the signature and all the content of another, without its students.
     * It starts with the sign-up closed and out of the site's home page. The files are copied too, so
     * changing one course does not change the other; what was linked stays linked.
     */
    async cloneCourse(id, { name, days }) {
      const copied = [...COURSE_FIELDS.filter((field) => field !== "name" && field !== "event_date"), "schedule", "address", "price", "signup_note", "self_paced", "signature"].join(", ");
      const content = [...CONTENT_FIELDS, "position", "hidden", "linked_id"].join(", ");
      return transaction(async (connection) => {
        const [{ insertId: courseId }] = await connection.execute(
          `INSERT INTO cert_courses (name, event_date, hidden, ${copied}) SELECT ?, ?, 1, ${copied} FROM cert_courses WHERE id = ?`,
          [name, days[0]?.date ?? null, id],
        );
        await saveDays(connection, courseId, days);
        const [sections] = await connection.execute("SELECT id FROM cert_sections WHERE course_id = ?", [id]);
        for (const section of sections) {
          const [{ insertId: sectionId }] = await connection.execute(
            "INSERT INTO cert_sections (course_id, title, position, hidden) SELECT ?, title, position, hidden FROM cert_sections WHERE id = ?",
            [courseId, section.id],
          );
          const [materials] = await connection.execute("SELECT id FROM cert_materials WHERE section_id = ? ORDER BY position, id", [section.id]);
          for (const material of materials) {
            const [{ insertId: materialId }] = await connection.execute(
              `INSERT INTO cert_materials (course_id, section_id, ${content}) SELECT ?, ?, ${content} FROM cert_materials WHERE id = ?`,
              [courseId, sectionId, material.id],
            );
            await connection.execute("INSERT INTO cert_material_chunks (material_id, position, content) SELECT ?, position, content FROM cert_material_chunks WHERE material_id = ?", [
              materialId,
              material.id,
            ]);
          }
        }
        return Number(courseId);
      });
    },

    async updateCourse(id, { days, ...course }) {
      await transaction(async (connection) => {
        await connection.execute(`UPDATE cert_courses SET ${COURSE_FIELDS.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`, [
          ...COURSE_FIELDS.map((field) => course[field]),
          id,
        ]);
        await saveDays(connection, id, days);
      });
    },

    /**
     * With its enrollments, roll calls, days and content; the students stay registered.
     * A course with a certificate, even a revoked one, is kept: the validation page needs it.
     */
    async deleteCourse(id) {
      return transaction(async (connection) => {
        // Locks the enrollments, so no certificate is issued in between.
        const [enrollments] = await connection.execute("SELECT code FROM cert_participants WHERE course_id = ? FOR UPDATE", [id]);
        if (enrollments.some(({ code }) => code)) return false;
        await connection.execute("DELETE FROM cert_participants WHERE course_id = ?", [id]);
        await handOver(connection, "course_id", id);
        await connection.execute("DELETE FROM cert_courses WHERE id = ?", [id]);
        return true;
      });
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

    /**
     * Enters who signed up alone: pre-enrolled or, in a self-paced course,
     * enrolled right away. Whoever is already in the course stays as they are.
     * Resolves to false when nothing changed.
     */
    async selfEnroll(courseId, studentId) {
      const result = await rows(
        `INSERT INTO cert_participants (course_id, student_id, status)
        SELECT c.id, ?, IF(c.self_paced, 'enrolled', 'pending') FROM cert_courses c
        WHERE c.id = ? AND NOT EXISTS (SELECT 1 FROM cert_participants p WHERE p.course_id = ? AND p.student_id = ?)`,
        [studentId, courseId, courseId, studentId],
      );
      return result.affectedRows > 0;
    },

    async setStatus(id, status) {
      await rows("UPDATE cert_participants SET status = ? WHERE id = ?", [status, id]);
    },

    /** Removes an enrollment without a certificate, and its roll calls. */
    async deleteParticipant(id) {
      const result = await rows("DELETE FROM cert_participants WHERE id = ? AND code IS NULL", [id]);
      return result.affectedRows > 0;
    },

    // --- Payment receipts
    async saveReceipt(participantId, { fileName, content }, sentAt) {
      await rows("REPLACE INTO cert_receipts (participant_id, file_name, content, sent_at) VALUES (?, ?, ?, ?)", [participantId, fileName, content, sentAt]);
    },

    async findReceipt(participantId) {
      const [receipt] = await rows("SELECT file_name, content FROM cert_receipts WHERE participant_id = ?", [participantId]);
      return receipt ?? null;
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

    // --- Content: the sections of a course and, in each one, texts, links and files
    async listSections(courseId) {
      return rows(`${SECTION} WHERE course_id = ? ORDER BY position, id`, [courseId]);
    },

    async findSection(id) {
      const [section] = await rows(`${SECTION} WHERE id = ?`, [id]);
      return section ?? null;
    },

    async insertSection(courseId, title) {
      const [last] = await rows("SELECT COALESCE(MAX(position), 0) AS position FROM cert_sections WHERE course_id = ?", [courseId]);
      await rows("INSERT INTO cert_sections (course_id, title, position) VALUES (?, ?, ?)", [courseId, title, Number(last.position) + 1]);
    },

    async updateSection(id, { title, hidden }) {
      await rows("UPDATE cert_sections SET title = ?, hidden = ? WHERE id = ?", [title, hidden ? 1 : 0, id]);
    },

    async orderSections(ids) {
      await saveOrder("cert_sections", ids);
    },

    /** With everything that is in it. */
    async deleteSection(id) {
      await transaction(async (connection) => {
        await handOver(connection, "section_id", id);
        await connection.execute("DELETE FROM cert_materials WHERE section_id = ?", [id]);
        await connection.execute("DELETE FROM cert_sections WHERE id = ?", [id]);
      });
    },

    /** In the order of each section, without the texts. */
    async listMaterials(courseId) {
      return rows(`${MATERIAL} WHERE m.course_id = ? ORDER BY m.position, m.id`, [courseId]);
    },

    async findMaterial(id) {
      const [material] = await rows(`${MATERIAL} WHERE m.id = ?`, [id]);
      return material ?? null;
    },

    /** Markdown of a text. */
    async findText(id) {
      const [material] = await rows("SELECT text FROM cert_materials WHERE id = ?", [await sourceOf(id)]);
      return material?.text ?? "";
    },

    async insertText(section, { title, text }) {
      return transaction((connection) => insertMaterial(connection, section, { title, text }));
    },

    // --- Images inside the texts
    async insertImage({ id, type, content }) {
      await rows("INSERT INTO cert_images (id, type, content) VALUES (?, ?, ?)", [id, type, content]);
    },

    async findImage(id) {
      const [image] = await rows("SELECT type, content FROM cert_images WHERE id = ?", [id]);
      return image ?? null;
    },

    async insertLink(section, { title, url, description }) {
      return transaction((connection) => insertMaterial(connection, section, { title, url, description }));
    },

    /** What a course can link to: the materials of the others, without the ones it already has. */
    async listLibrary(courseId) {
      return rows(
        `SELECT o.id, o.title, o.url, o.file_name, o.file_size, o.text IS NOT NULL AS is_text, c.id AS course_id, c.name AS course
        FROM cert_materials o JOIN cert_courses c ON c.id = o.course_id
        WHERE o.linked_id IS NULL AND o.section_id IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM cert_materials u WHERE u.course_id = ? AND COALESCE(u.linked_id, u.id) = o.id)
        ORDER BY c.id DESC, o.section_id, o.position, o.id`,
        [courseId],
      );
    },

    async linkMaterials(section, sourceIds) {
      await transaction(async (connection) => {
        for (const id of sourceIds) await insertMaterial(connection, section, { title: "", linked_id: id });
      });
    },

    /** All the parts or nothing: a file is never left incomplete. */
    async insertFile(section, { title, description, fileName, content }) {
      return transaction(async (connection) => {
        const id = await insertMaterial(connection, section, { title, description, file_name: fileName, file_size: content.length });
        for (let position = 0; position * CHUNK_BYTES < content.length; position += 1) {
          await connection.execute("INSERT INTO cert_material_chunks (material_id, position, content) VALUES (?, ?, ?)", [
            id,
            position,
            content.subarray(position * CHUNK_BYTES, (position + 1) * CHUNK_BYTES),
          ]);
        }
        return id;
      });
    },

    /** Only the given fields. The content changes in every course that shows the material; "hidden", only in this one. */
    async updateMaterial(id, { hidden, ...content }) {
      if (hidden !== undefined) await rows("UPDATE cert_materials SET hidden = ? WHERE id = ?", [hidden, id]);
      const fields = Object.keys(content);
      if (fields.length === 0) return;
      await rows(`UPDATE cert_materials SET ${fields.map((field) => `${field} = ?`).join(", ")} WHERE id = ?`, [...Object.values(content), await sourceOf(id)]);
    },

    /** To the end of another section of the same course. */
    async moveToSection(id, sectionId) {
      const [last] = await rows("SELECT COALESCE(MAX(position), 0) AS position FROM cert_materials WHERE section_id = ?", [sectionId]);
      await rows("UPDATE cert_materials SET section_id = ?, position = ? WHERE id = ?", [sectionId, Number(last.position) + 1, id]);
    },

    async orderMaterials(ids) {
      await saveOrder("cert_materials", ids);
    },

    /** The file, one part in memory at a time. */
    async *readFile(id) {
      const source = await sourceOf(id);
      for (let position = 0; ; position += 1) {
        const [chunk] = await rows("SELECT content FROM cert_material_chunks WHERE material_id = ? AND position = ?", [source, position]);
        if (!chunk) return;
        yield chunk.content;
      }
    },

    async deleteMaterial(id) {
      await transaction(async (connection) => {
        await handOver(connection, "id", id);
        await connection.execute("DELETE FROM cert_materials WHERE id = ?", [id]);
      });
    },

    // --- What each student has done of the content
    async listDone(studentId, courseId) {
      const done = await rows("SELECT d.material_id FROM cert_progress d JOIN cert_materials m ON m.id = d.material_id WHERE d.student_id = ? AND m.course_id = ?", [studentId, courseId]);
      return done.map((item) => item.material_id);
    },

    /** Marks an item as done or, without a date, takes the mark off. */
    async setDone(studentId, materialId, doneAt) {
      if (doneAt) await rows("INSERT IGNORE INTO cert_progress (student_id, material_id, done_at) VALUES (?, ?, ?)", [studentId, materialId, doneAt]);
      else await rows("DELETE FROM cert_progress WHERE student_id = ? AND material_id = ?", [studentId, materialId]);
    },

    /** Of what the students see, how many items each one has done: [{ student_id, done }]. */
    async listProgress(courseId) {
      return rows(`SELECT d.student_id, COUNT(*) AS done FROM ${VISIBLE_MATERIALS} JOIN cert_progress d ON d.material_id = m.id WHERE m.course_id = ? GROUP BY d.student_id`, [courseId]);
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
      const students = await rows(`${STUDENT} ORDER BY name, id`);
      const enrollments = await rows(
        `SELECT p.student_id, p.status, c.id, c.name FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
        ORDER BY c.event_date DESC, c.id DESC`,
      );
      const byStudent = new Map(students.map((student) => [student.id, { ...student, courses: [] }]));
      for (const { student_id: studentId, ...course } of enrollments) byStudent.get(studentId)?.courses.push(course);
      return [...byStudent.values()];
    },

    async findStudent(id) {
      const [student] = await rows(`${STUDENT} WHERE id = ?`, [id]);
      return student ?? null;
    },

    /** Includes the password hash: for the login. */
    async findStudentByEmail(email) {
      const [student] = await rows("SELECT id, name, email, password_hash, approval FROM cert_students WHERE email = ?", [email]);
      return student ?? null;
    },

    async insertStudent({ name, email, approval = "approved" }) {
      const result = await rows("INSERT INTO cert_students (name, email, approval) VALUES (?, ?, ?)", [name, email, approval]);
      return Number(result.insertId);
    },

    async updateStudent(id, { name, email }) {
      await rows("UPDATE cert_students SET name = ?, email = ? WHERE id = ?", [name, email, id]);
    },

    async updateProfile(id, profile) {
      await rows(`UPDATE cert_students SET ${PROFILE_KEYS.map((key) => `${key} = ?`).join(", ")} WHERE id = ?`, [
        ...PROFILE_KEYS.map((key) => profile[key]),
        id,
      ]);
    },

    async setAccepted(id, acceptedAt) {
      await rows("UPDATE cert_students SET accepted_at = ? WHERE id = ?", [acceptedAt, id]);
    },

    async setNews(id, news, answeredAt) {
      await rows("UPDATE cert_students SET news = ?, news_at = ? WHERE id = ?", [news ? 1 : 0, answeredAt, id]);
    },

    async approveStudent(id) {
      await rows("UPDATE cert_students SET approval = 'approved' WHERE id = ?", [id]);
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
        `SELECT p.id, p.course_id, p.status, p.code, p.issued_at, p.revoked_at, c.name AS course, c.event_date, ${END_DATE}, c.place, c.hours,
          c.self_paced, c.price, (SELECT r.sent_at FROM cert_receipts r WHERE r.participant_id = p.id) AS receipt_at,
          (SELECT COUNT(*) FROM ${VISIBLE_MATERIALS} WHERE m.course_id = c.id) AS items,
          (SELECT COUNT(*) FROM ${VISIBLE_MATERIALS} JOIN cert_progress d ON d.material_id = m.id AND d.student_id = p.student_id WHERE m.course_id = c.id) AS items_done
        FROM cert_participants p JOIN cert_courses c ON c.id = p.course_id
        WHERE p.student_id = ? ORDER BY c.event_date DESC, p.id DESC`,
        [studentId],
      );
    },

    async savePasswordToken({ tokenHash, studentId, courseId = null, newEmail = null, news = null, expiresAtMs }) {
      await rows("INSERT INTO cert_password_tokens (token_hash, student_id, course_id, new_email, news, expires_at_ms) VALUES (?, ?, ?, ?, ?, ?)", [
        tokenHash,
        studentId,
        courseId,
        newEmail,
        news,
        expiresAtMs,
      ]);
    },

    /** Uses up the code of an e-mail change. Returns the new address, or null. */
    async takeEmailToken(tokenHash, studentId, nowMs) {
      const [token] = await rows(
        "SELECT new_email FROM cert_password_tokens WHERE token_hash = ? AND student_id = ? AND new_email IS NOT NULL AND expires_at_ms > ?",
        [tokenHash, studentId, nowMs],
      );
      if (!token) return null;
      const result = await rows("DELETE FROM cert_password_tokens WHERE token_hash = ?", [tokenHash]);
      return result.affectedRows > 0 ? token.new_email : null;
    },

    /** The id of the student of a code that still works, without using it up. */
    async findPasswordTokenOwner(tokenHash, nowMs) {
      const [token] = await rows("SELECT student_id FROM cert_password_tokens WHERE token_hash = ? AND new_email IS NULL AND expires_at_ms > ?", [tokenHash, nowMs]);
      return token?.student_id ?? null;
    },

    /** Uses up the link: only the request that deletes it gets the student and the course, if any. */
    async takePasswordToken(tokenHash, nowMs) {
      const [token] = await rows("SELECT student_id, course_id, news FROM cert_password_tokens WHERE token_hash = ? AND new_email IS NULL AND expires_at_ms > ?", [
        tokenHash,
        nowMs,
      ]);
      if (!token) return null;
      const result = await rows("DELETE FROM cert_password_tokens WHERE token_hash = ?", [tokenHash]);
      return result.affectedRows > 0 ? { studentId: token.student_id, courseId: token.course_id, news: token.news } : null;
    },

    async createStudentSession({ idHash, studentId, expiresAtMs }) {
      await rows("INSERT INTO cert_student_sessions (id_hash, student_id, expires_at_ms) VALUES (?, ?, ?)", [
        idHash,
        studentId,
        expiresAtMs,
      ]);
    },

    async findStudentSession(idHash, nowMs) {
      const [session] = await rows(
        "SELECT student_id FROM cert_student_sessions WHERE id_hash = ? AND expires_at_ms > ?",
        [idHash, nowMs],
      );
      return session ? this.findStudent(session.student_id) : null;
    },

    async deleteStudentSession(idHash) {
      await rows("DELETE FROM cert_student_sessions WHERE id_hash = ?", [idHash]);
    },

    // --- Two-step verification of the student
    async findTwoFactor(studentId) {
      const [factor] = await rows("SELECT secret, enabled_at_ms, recovery_hashes FROM cert_student_two_factor WHERE student_id = ?", [studentId]);
      return factor ? { ...factor, recovery_hashes: factor.recovery_hashes.split(",").filter(Boolean) } : null;
    },

    /** False when this code, or a later one, was already used. */
    async useTwoFactorStep(studentId, step) {
      const result = await rows("UPDATE cert_student_two_factor SET last_step = ? WHERE student_id = ? AND last_step < ?", [step, studentId, step]);
      return result.affectedRows === 1;
    },

    /** False when another login used a code meanwhile. */
    async replaceRecoveryHashes(studentId, current, next) {
      const result = await rows("UPDATE cert_student_two_factor SET recovery_hashes = ? WHERE student_id = ? AND recovery_hashes = ?", [
        next.join(","),
        studentId,
        current.join(","),
      ]);
      return result.affectedRows === 1;
    },

    /** A new secret, which only counts once the student confirms a code (enableTwoFactor). */
    async savePendingTwoFactor(studentId, secret) {
      await rows(
        `INSERT INTO cert_student_two_factor (student_id, secret) VALUES (?, ?)
        ON DUPLICATE KEY UPDATE secret = IF(enabled_at_ms IS NULL, VALUES(secret), secret)`,
        [studentId, secret],
      );
    },

    async enableTwoFactor(studentId, { nowMs, step, recoveryHashes }) {
      const result = await rows(
        "UPDATE cert_student_two_factor SET enabled_at_ms = ?, last_step = ?, recovery_hashes = ? WHERE student_id = ? AND enabled_at_ms IS NULL",
        [nowMs, step, recoveryHashes.join(","), studentId],
      );
      return result.affectedRows === 1;
    },

    async deleteTwoFactor(studentId) {
      await rows("DELETE FROM cert_student_two_factor WHERE student_id = ?", [studentId]);
    },

    /** Also removes who signed up alone and, after 7 days, never confirmed the e-mail. */
    async deleteExpiredStudentAccess(nowMs) {
      await rows(
        `DELETE FROM cert_students WHERE approval = 'waiting' AND password_hash IS NULL AND created_at < NOW() - INTERVAL 7 DAY
          AND NOT EXISTS (SELECT 1 FROM cert_participants p WHERE p.student_id = cert_students.id)`,
      );
      await rows("DELETE FROM cert_password_tokens WHERE expires_at_ms <= ?", [nowMs]);
      await rows("DELETE FROM cert_student_sessions WHERE expires_at_ms <= ?", [nowMs]);
    },
  };
}
