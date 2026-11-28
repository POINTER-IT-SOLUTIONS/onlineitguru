CREATE TABLE IF NOT EXISTS upcoming_batches (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  course_id VARCHAR(255) NULL,
  name VARCHAR(255) NOT NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  timing VARCHAR(255) NULL,
  timezone VARCHAR(100) NOT NULL DEFAULT 'Asia/Kolkata',
  description TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  INDEX idx_upcoming_batches_course_id (course_id),
  INDEX idx_upcoming_batches_active (is_active, deleted_at),
  INDEX idx_upcoming_batches_dates (start_date, end_date),
  INDEX idx_upcoming_batches_sort (sort_order, created_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE upcoming_batches CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE upcoming_batches MODIFY COLUMN id VARCHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL;
ALTER TABLE upcoming_batches MODIFY COLUMN course_id VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL;
