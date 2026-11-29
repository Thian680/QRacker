-- QRacker schema. Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  student_id    VARCHAR(20)  NOT NULL UNIQUE,   -- e.g. ESU-PAGA-1234-12345 (the admin uses "admin")
  full_name     VARCHAR(160) NOT NULL,          -- what the app shows: "Juan Dela Cruz"
  last_name     VARCHAR(60)  NULL,              -- used to sort the attendance sheet
  first_name    VARCHAR(80)  NULL,
  email         VARCHAR(100) NOT NULL UNIQUE,
  year_level    TINYINT UNSIGNED NULL,          -- 1 to 4 (empty for the admin)
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('admin','student') NOT NULL DEFAULT 'student',
  status        ENUM('pending','approved') NOT NULL DEFAULT 'pending',
  id_photo_path VARCHAR(255) NULL,              -- deleted once the admin reviews the account
  selfie_path   VARCHAR(255) NULL,              -- becomes the profile picture
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (year_level IS NULL OR year_level BETWEEN 1 AND 4)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(150) NOT NULL,
  session_date DATE NOT NULL,
  start_time   TIME NOT NULL,
  late_after   TIME NOT NULL,
  end_time     TIME NOT NULL,
  qr_token     VARCHAR(64) NOT NULL UNIQUE,     -- the session code: inside the QR and typeable
  created_by   INT UNSIGNED NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sessions_creator FOREIGN KEY (created_by)
    REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attendance (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  session_id  INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  status      ENUM('present','late','absent') NOT NULL,
  method      ENUM('qr','manual') NOT NULL DEFAULT 'qr',   -- scanned by the student, or set by the admin
  marked_by   INT UNSIGNED NULL,
  remarks     VARCHAR(255) NULL,
  scanned_at  DATETIME NOT NULL,
  UNIQUE KEY uq_attendance_session_user (session_id, user_id),
  CONSTRAINT fk_attendance_session FOREIGN KEY (session_id)
    REFERENCES sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_marker FOREIGN KEY (marked_by)
    REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
