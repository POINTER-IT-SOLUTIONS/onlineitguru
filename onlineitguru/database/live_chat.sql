CREATE TABLE IF NOT EXISTS chat_sessions (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  visitor_session_id VARCHAR(120) NOT NULL,
  visitor_name VARCHAR(255) NULL,
  visitor_email VARCHAR(255) NULL,
  visitor_phone VARCHAR(50) NULL,
  page_path VARCHAR(500) NULL,
  course_slug VARCHAR(255) NULL,
  course_title VARCHAR(255) NULL,
  status ENUM('ai_active', 'waiting_for_agent', 'human_active', 'closed') NOT NULL DEFAULT 'ai_active',
  assigned_admin_id VARCHAR(36) NULL,
  assigned_admin_name VARCHAR(255) NULL,
  unread_for_admin INT NOT NULL DEFAULT 1,
  idle_nudge_sent_at TIMESTAMP NULL,
  details_requested_at TIMESTAMP NULL,
  waiting_since TIMESTAMP NULL,
  wait_fallback_sent_at TIMESTAMP NULL,
  last_message_preview VARCHAR(500) NULL,
  last_message_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chat_sessions_visitor (visitor_session_id),
  INDEX idx_chat_sessions_status (status, last_message_at),
  INDEX idx_chat_sessions_assigned (assigned_admin_id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  session_id VARCHAR(36) NOT NULL,
  sender_type ENUM('visitor', 'ai', 'agent', 'system') NOT NULL,
  sender_id VARCHAR(36) NULL,
  sender_name VARCHAR(255) NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_chat_messages_session_id (session_id, id)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS chat_agent_presence (
  user_id VARCHAR(36) NOT NULL PRIMARY KEY,
  is_available TINYINT(1) NOT NULL DEFAULT 0,
  last_heartbeat_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_chat_presence_available (is_available, last_heartbeat_at)
) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
