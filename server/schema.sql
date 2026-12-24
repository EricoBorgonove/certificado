-- Certificates app (MariaDB 10.5+ / MySQL 8), in the same database as the
-- site: the login uses the site's admin_users and admin_sessions.
-- Idempotent: the app runs it when it starts. It only creates what is missing.

CREATE TABLE IF NOT EXISTS cert_courses (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  -- Line above the course name, as "pela conclusão da".
  completion_text VARCHAR(80) NOT NULL,
  event_date DATE NOT NULL,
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

-- code and issued_at are filled when the certificate is issued.
CREATE TABLE IF NOT EXISTS cert_participants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  course_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NULL,
  attended TINYINT(1) NOT NULL DEFAULT 0,
  code VARCHAR(24) NULL,
  issued_at DATETIME NULL,
  revoked_at DATETIME NULL,
  -- Last time the certificate was sent by e-mail.
  emailed_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cert_participants_code (code),
  KEY idx_cert_participants_course (course_id),
  CONSTRAINT fk_cert_participants_course FOREIGN KEY (course_id) REFERENCES cert_courses (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Student login: the code sent by e-mail (only its hash) and the sessions.
-- utf8mb4_bin: "josé@" and "jose@" are different mailboxes.
CREATE TABLE IF NOT EXISTS cert_login_codes (
  email VARCHAR(254) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS cert_student_sessions (
  id_hash CHAR(64) NOT NULL,
  email VARCHAR(254) NOT NULL,
  expires_at_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id_hash)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
