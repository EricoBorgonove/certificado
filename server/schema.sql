-- Certificates app (MariaDB 10.5+ / MySQL 8), in the same database as the
-- site: the admin login uses the site's admin_users and admin_sessions.
-- Idempotent: the app runs it when it starts. It only creates what is missing;
-- changes to tables that already exist are in repository.js.

CREATE TABLE IF NOT EXISTS cert_courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  -- Line above the course name, as "pela conclusão da".
  completion_text VARCHAR(80) NOT NULL,
  -- NULL in a self-paced course.
  event_date DATE NULL,
  place VARCHAR(80) NOT NULL,
  hours SMALLINT UNSIGNED NOT NULL,
  content VARCHAR(600) NOT NULL DEFAULT '',
  instructor_name VARCHAR(120) NOT NULL,
  instructor_role VARCHAR(120) NOT NULL,
  code_prefix VARCHAR(8) NOT NULL,
  -- PNG with a transparent background, or NULL for the line alone.
  signature MEDIUMBLOB NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- One row per person, whatever the number of courses. The personal data is in
-- STUDENT_COLUMNS (repository.js), added to this table right after it is created.
CREATE TABLE IF NOT EXISTS cert_students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(120) NOT NULL,
  -- The login. utf8mb4_bin: "josé@" and "jose@" are different mailboxes.
  email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NULL,
  -- NULL until the student creates the password.
  password_hash VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cert_students_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The enrollment of a student in a course. code and issued_at are filled when
-- the certificate is issued.
CREATE TABLE IF NOT EXISTS cert_participants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  -- pending: has not paid yet. finished: may receive the certificate.
  status ENUM('pending', 'enrolled', 'canceled', 'finished') NOT NULL DEFAULT 'enrolled',
  code VARCHAR(24) NULL,
  issued_at DATETIME NULL,
  revoked_at DATETIME NULL,
  -- Last time the certificate was sent by e-mail.
  emailed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cert_participants_code (code),
  KEY idx_cert_participants_course (course_id),
  CONSTRAINT fk_cert_participants_course FOREIGN KEY (course_id) REFERENCES cert_courses (id),
  CONSTRAINT fk_cert_participants_student FOREIGN KEY (student_id) REFERENCES cert_students (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Roll call: one row per enrollment and class day.
CREATE TABLE IF NOT EXISTS cert_attendance (
  participant_id INT UNSIGNED NOT NULL,
  class_date DATE NOT NULL,
  present TINYINT(1) NOT NULL,
  PRIMARY KEY (participant_id, class_date),
  CONSTRAINT fk_cert_attendance_participant FOREIGN KEY (participant_id) REFERENCES cert_participants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Links to create a password and student sessions: only the hash of each token.
CREATE TABLE IF NOT EXISTS cert_password_tokens (
  token_hash CHAR(64) NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  expires_at_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (token_hash),
  CONSTRAINT fk_cert_password_tokens_student FOREIGN KEY (student_id) REFERENCES cert_students (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cert_student_sessions (
  id_hash CHAR(64) NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  expires_at_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id_hash),
  CONSTRAINT fk_cert_student_sessions_student FOREIGN KEY (student_id) REFERENCES cert_students (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Two-step verification, which each student may turn on. No row, or enabled_at_ms NULL: off.
CREATE TABLE IF NOT EXISTS cert_student_two_factor (
  student_id INT UNSIGNED NOT NULL,
  -- Base32. The server needs it to check the codes, so it cannot be a hash.
  secret VARCHAR(64) NOT NULL,
  enabled_at_ms BIGINT UNSIGNED NULL,
  -- 30-second step of the last code used: a code is never accepted twice.
  last_step BIGINT UNSIGNED NOT NULL DEFAULT 0,
  -- SHA-256 of the unused recovery codes, separated by commas.
  recovery_hashes VARCHAR(1000) NOT NULL DEFAULT '',
  PRIMARY KEY (student_id),
  CONSTRAINT fk_cert_student_two_factor_student FOREIGN KEY (student_id) REFERENCES cert_students (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The parts of the content of a course, in the order the admin chose.
CREATE TABLE IF NOT EXISTS cert_sections (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  position INT UNSIGNED NOT NULL DEFAULT 0,
  -- Still being prepared: the students do not see it.
  hidden TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cert_sections_course (course_id),
  CONSTRAINT fk_cert_sections_course FOREIGN KEY (course_id) REFERENCES cert_courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- What the students of a course can open: a text, a link or a file. The section,
-- the order and the text are in MATERIAL_COLUMNS (repository.js).
CREATE TABLE IF NOT EXISTS cert_materials (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  -- NULL when it is a file.
  url VARCHAR(1000) NULL,
  file_name VARCHAR(160) NULL,
  file_size INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_cert_materials_course (course_id),
  CONSTRAINT fk_cert_materials_course FOREIGN KEY (course_id) REFERENCES cert_courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- What each student has marked as done.
CREATE TABLE IF NOT EXISTS cert_progress (
  student_id INT UNSIGNED NOT NULL,
  material_id INT UNSIGNED NOT NULL,
  done_at DATETIME NOT NULL,
  PRIMARY KEY (student_id, material_id),
  CONSTRAINT fk_cert_progress_student FOREIGN KEY (student_id) REFERENCES cert_students (id) ON DELETE CASCADE,
  CONSTRAINT fk_cert_progress_material FOREIGN KEY (material_id) REFERENCES cert_materials (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The content of a file, in parts smaller than the database's packet limit.
-- In the database it survives a new deploy and is part of its backup.
CREATE TABLE IF NOT EXISTS cert_material_chunks (
  material_id INT UNSIGNED NOT NULL,
  position SMALLINT UNSIGNED NOT NULL,
  content MEDIUMBLOB NOT NULL,
  PRIMARY KEY (material_id, position),
  CONSTRAINT fk_cert_material_chunks_material FOREIGN KEY (material_id) REFERENCES cert_materials (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The class days of a course. event_date, in cert_courses, is the first one.
CREATE TABLE IF NOT EXISTS cert_course_days (
  course_id INT UNSIGNED NOT NULL,
  class_date DATE NOT NULL,
  -- "08:00". NULL in courses older than this table, until they are saved again.
  start_time CHAR(5) NULL,
  end_time CHAR(5) NULL,
  PRIMARY KEY (course_id, class_date),
  CONSTRAINT fk_cert_course_days_course FOREIGN KEY (course_id) REFERENCES cert_courses (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The images inside the texts, which have their address. They belong to no course: a
-- cloned or linked text shows the same image.
CREATE TABLE IF NOT EXISTS cert_images (
  id CHAR(32) NOT NULL,
  type VARCHAR(20) NOT NULL,
  content MEDIUMBLOB NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The payment receipt sent by a pre-enrolled student. A new one takes the place of the last.
CREATE TABLE IF NOT EXISTS cert_receipts (
  participant_id INT UNSIGNED NOT NULL,
  file_name VARCHAR(160) NOT NULL,
  content MEDIUMBLOB NOT NULL,
  sent_at DATETIME NOT NULL,
  PRIMARY KEY (participant_id),
  CONSTRAINT fk_cert_receipts_participant FOREIGN KEY (participant_id) REFERENCES cert_participants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- The courses of server/courses already added. The row stays when the admin deletes the course, so it does not come back.
CREATE TABLE IF NOT EXISTS cert_ready_courses (
  slug VARCHAR(80) NOT NULL,
  added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
