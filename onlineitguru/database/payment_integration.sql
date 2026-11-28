CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NULL,
  course_id CHAR(36) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  customer_email VARCHAR(255) NOT NULL,
  customer_phone VARCHAR(32) NULL,
  merchant_txn_no VARCHAR(20) NOT NULL,
  gateway VARCHAR(50) NOT NULL DEFAULT 'icici',
  amount DECIMAL(10,2) NOT NULL,
  currency_code VARCHAR(3) NOT NULL DEFAULT '356',
  status VARCHAR(32) NOT NULL DEFAULT 'initiated',
  gateway_txn_id VARCHAR(64) NULL,
  gateway_payment_id VARCHAR(64) NULL,
  payment_mode VARCHAR(64) NULL,
  payment_instrument VARCHAR(255) NULL,
  payment_request LONGTEXT NULL,
  initiate_response LONGTEXT NULL,
  callback_response LONGTEXT NULL,
  status_response LONGTEXT NULL,
  secure_hash_verified TINYINT(1) NOT NULL DEFAULT 0,
  failure_reason VARCHAR(500) NULL,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  UNIQUE KEY payments_merchant_txn_no_unique (merchant_txn_no),
  KEY payments_user_id_index (user_id),
  KEY payments_customer_email_index (customer_email),
  KEY payments_course_id_index (course_id),
  KEY payments_status_index (status)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE payments MODIFY user_id CHAR(36) NULL;
ALTER TABLE payments CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS course_enrollments (
  id CHAR(36) NOT NULL,
  user_id CHAR(36) NOT NULL,
  course_id CHAR(36) NOT NULL,
  payment_id CHAR(36) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  enrolled_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY course_enrollments_user_id_index (user_id),
  KEY course_enrollments_course_id_index (course_id),
  KEY course_enrollments_payment_id_index (payment_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
ALTER TABLE course_enrollments CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
