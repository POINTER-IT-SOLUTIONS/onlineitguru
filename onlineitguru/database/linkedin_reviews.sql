CREATE TABLE IF NOT EXISTS linkedin_reviews (
  id CHAR(36) NOT NULL,
  reviewer_name VARCHAR(255) NOT NULL,
  reviewer_headline VARCHAR(255) NULL,
  reviewer_profile_url VARCHAR(500) NULL,
  reviewer_avatar_url VARCHAR(500) NULL,
  review_text TEXT NOT NULL,
  rating TINYINT NULL,
  review_url VARCHAR(500) NULL,
  posted_at DATETIME NULL,
  source VARCHAR(50) NOT NULL DEFAULT 'linkedin',
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  position INT NOT NULL DEFAULT 0,
  linkedin_source_id VARCHAR(255) NULL,
  raw_data LONGTEXT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  deleted_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY linkedin_reviews_status_index (status),
  KEY linkedin_reviews_featured_index (is_featured),
  KEY linkedin_reviews_position_index (position),
  UNIQUE KEY linkedin_reviews_source_unique (linkedin_source_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE linkedin_reviews CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
ALTER TABLE linkedin_reviews ADD COLUMN IF NOT EXISTS linkedin_source_id VARCHAR(255) NULL AFTER position;
ALTER TABLE linkedin_reviews ADD UNIQUE INDEX IF NOT EXISTS linkedin_reviews_source_unique (linkedin_source_id);

CREATE TABLE IF NOT EXISTS linkedin_oauth_tokens (
  id CHAR(36) NOT NULL,
  provider VARCHAR(50) NOT NULL DEFAULT 'linkedin',
  access_token LONGTEXT NOT NULL,
  refresh_token LONGTEXT NULL,
  scope VARCHAR(1000) NULL,
  expires_at DATETIME NULL,
  refresh_expires_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY linkedin_oauth_tokens_provider_index (provider)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE linkedin_oauth_tokens CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
