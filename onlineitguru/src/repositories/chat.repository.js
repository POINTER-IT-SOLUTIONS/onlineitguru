const { randomUUID } = require('crypto');
const { query } = require('../db/mysql');

let tablesReadyPromise = null;

async function ensureChatTables() {
  if (!tablesReadyPromise) {
    tablesReadyPromise = (async () => {
      await query(`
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
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      await query(`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
          session_id VARCHAR(36) NOT NULL,
          sender_type ENUM('visitor', 'ai', 'agent', 'system') NOT NULL,
          sender_id VARCHAR(36) NULL,
          sender_name VARCHAR(255) NULL,
          content TEXT NOT NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_chat_messages_session_id (session_id, id)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      // Ensure new columns exist on already-created chat_sessions tables
      const cols = await query(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chat_sessions'`
      );
      const colNames = new Set(cols.map((c) => c.COLUMN_NAME));
      if (!colNames.has('idle_nudge_sent_at')) {
        await query(`ALTER TABLE chat_sessions ADD COLUMN idle_nudge_sent_at TIMESTAMP NULL AFTER unread_for_admin`);
      }
      if (!colNames.has('details_requested_at')) {
        await query(`ALTER TABLE chat_sessions ADD COLUMN details_requested_at TIMESTAMP NULL AFTER idle_nudge_sent_at`);
      }
      if (!colNames.has('waiting_since')) {
        await query(`ALTER TABLE chat_sessions ADD COLUMN waiting_since TIMESTAMP NULL AFTER details_requested_at`);
      }
      if (!colNames.has('wait_fallback_sent_at')) {
        await query(`ALTER TABLE chat_sessions ADD COLUMN wait_fallback_sent_at TIMESTAMP NULL AFTER waiting_since`);
      }

      await query(`
        CREATE TABLE IF NOT EXISTS chat_agent_presence (
          user_id VARCHAR(36) NOT NULL PRIMARY KEY,
          is_available TINYINT(1) NOT NULL DEFAULT 0,
          last_heartbeat_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          INDEX idx_chat_presence_available (is_available, last_heartbeat_at)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);
    })().catch((err) => {
      tablesReadyPromise = null;
      throw err;
    });
  }
  return tablesReadyPromise;
}

const PRESENCE_STALE_SECONDS = 120;

function parseAvailabilityFlag(flag) {
  if (flag === true || flag === 1 || flag === '1') return true;
  if (Buffer.isBuffer(flag) && flag.length > 0 && flag[0] === 1) return true;
  return false;
}

async function setAgentPresence({ userId, available }) {
  await ensureChatTables();
  const wanted = Boolean(available);
  await query(
    `INSERT INTO chat_agent_presence (user_id, is_available, last_heartbeat_at, updated_at)
     VALUES (?, ?, NOW(), NOW())
     ON DUPLICATE KEY UPDATE
       is_available = VALUES(is_available),
       last_heartbeat_at = NOW(),
       updated_at = NOW()`,
    [userId, wanted ? 1 : 0]
  );
  // Return the value we just wrote — do not apply heartbeat "fresh" gate here
  // (that gate is only for matching agents to live chats).
  return {
    userId,
    available: wanted,
    lastHeartbeatAt: new Date().toISOString()
  };
}

async function heartbeatAgentPresence(userId) {
  await ensureChatTables();
  // Only refresh heartbeat for agents who are currently marked available
  await query(
    `UPDATE chat_agent_presence
     SET last_heartbeat_at = NOW(),
         updated_at = NOW()
     WHERE user_id = ? AND is_available = 1`,
    [userId]
  );
  return getAgentPresence(userId);
}

async function getAgentPresence(userId) {
  await ensureChatTables();
  const rows = await query(
    `SELECT user_id, is_available, last_heartbeat_at,
            TIMESTAMPDIFF(SECOND, last_heartbeat_at, NOW()) AS age_seconds
     FROM chat_agent_presence
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );
  const row = rows[0];
  if (!row) {
    return { userId, available: false, lastHeartbeatAt: null };
  }
  const ageSeconds = Number(row.age_seconds);
  const fresh =
    Number.isFinite(ageSeconds) && ageSeconds >= 0 && ageSeconds <= PRESENCE_STALE_SECONDS;
  const isOn = parseAvailabilityFlag(row.is_available);
  return {
    userId: row.user_id,
    // Stored preference (for navbar toggle). Freshness is applied in listAvailableAgents SQL.
    available: isOn,
    effectiveAvailable: isOn && fresh,
    lastHeartbeatAt: row.last_heartbeat_at
  };
}

async function listAvailableAgents() {
  await ensureChatTables();
  // Accept either a fresh heartbeat OR a recent availability toggle (covers first seconds after Human ON)
  return query(
    `SELECT p.user_id AS id, u.name, u.email, u.avatar,
            (SELECT COUNT(*) FROM chat_sessions cs
             WHERE cs.assigned_admin_id = p.user_id AND cs.status = 'human_active') AS active_chats
     FROM chat_agent_presence p
     INNER JOIN users u ON u.id = p.user_id AND u.deleted_at IS NULL
     WHERE p.is_available = 1
       AND (
         TIMESTAMPDIFF(SECOND, p.last_heartbeat_at, NOW()) <= ?
         OR TIMESTAMPDIFF(SECOND, p.updated_at, NOW()) <= ?
       )
     ORDER BY active_chats ASC, p.last_heartbeat_at DESC`,
    [PRESENCE_STALE_SECONDS, PRESENCE_STALE_SECONDS]
  );
}

async function getUserAvatar(userId) {
  if (!userId) return null;
  const rows = await query(
    `SELECT avatar, name FROM users WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
    [userId]
  );
  const row = rows[0];
  if (!row) return null;
  const avatar = String(row.avatar || '').trim();
  return avatar || null;
}

async function enrichSession(session) {
  if (!session) return null;
  if (session.assignedAdminId) {
    session.assignedAdminAvatar = await getUserAvatar(session.assignedAdminId);
  } else {
    session.assignedAdminAvatar = null;
  }
  return session;
}

async function releaseAgentLiveChats(adminId) {
  await ensureChatTables();
  const rows = await query(
    `SELECT id FROM chat_sessions
     WHERE assigned_admin_id = ?
       AND status = 'human_active'`,
    [adminId]
  );
  for (const row of rows) {
    await query(
      `UPDATE chat_sessions
       SET status = 'ai_active',
           assigned_admin_id = NULL,
           assigned_admin_name = NULL,
           waiting_since = NULL,
           wait_fallback_sent_at = NULL,
           updated_at = NOW()
       WHERE id = ?`,
      [row.id]
    );
    await query(
      `INSERT INTO chat_messages (session_id, sender_type, sender_name, content, created_at)
       VALUES (?, 'system', 'System', ?, NOW())`,
      [row.id, 'Advisor went offline. Our Learning Consultant is back to help you.']
    );
  }
  return rows.length;
}

async function listAdvisorAvatars(limit = 3) {
  await ensureChatTables();
  const available = await query(
    `SELECT u.id, u.name, u.avatar
     FROM chat_agent_presence p
     INNER JOIN users u ON u.id = p.user_id AND u.deleted_at IS NULL
     INNER JOIN user_roles ur ON ur.user_id = u.id AND ur.deleted_at IS NULL
       AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     INNER JOIN roles r ON r.id = ur.role_id AND r.deleted_at IS NULL
       AND (r.is_deleted IS NULL OR r.is_deleted = 0)
       AND r.name = 'admin'
     WHERE p.is_available = 1
       AND TIMESTAMPDIFF(SECOND, p.last_heartbeat_at, NOW()) <= ?
       AND u.avatar IS NOT NULL AND TRIM(u.avatar) != ''
     ORDER BY p.last_heartbeat_at DESC
     LIMIT ?`,
    [PRESENCE_STALE_SECONDS, Number(limit) || 3]
  );
  if (available.length >= (Number(limit) || 3)) {
    return available.map((a) => ({ id: a.id, name: a.name, avatar: a.avatar }));
  }

  const seen = new Set(available.map((a) => a.id));
  const fallback = await query(
    `SELECT u.id, u.name, u.avatar
     FROM users u
     INNER JOIN user_roles ur ON ur.user_id = u.id AND ur.deleted_at IS NULL
       AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     INNER JOIN roles r ON r.id = ur.role_id AND r.deleted_at IS NULL
       AND (r.is_deleted IS NULL OR r.is_deleted = 0)
       AND r.name = 'admin'
     WHERE u.deleted_at IS NULL
       AND u.avatar IS NOT NULL AND TRIM(u.avatar) != ''
     ORDER BY u.updated_at DESC
     LIMIT ?`,
    [Number(limit) || 3]
  );

  const merged = [...available];
  for (const row of fallback) {
    if (seen.has(row.id)) continue;
    merged.push(row);
    seen.add(row.id);
    if (merged.length >= (Number(limit) || 3)) break;
  }
  return merged.map((a) => ({ id: a.id, name: a.name, avatar: a.avatar }));
}

function resolveCounsellorDisplayName(name) {
  const raw = String(name || '').trim();
  if (!raw || raw.toLowerCase() === 'admin' || raw.toLowerCase() === 'super admin') {
    return 'Advisor';
  }
  return raw;
}

async function autoAssignAvailableAgent(sessionId) {
  await ensureChatTables();
  const session = await findById(sessionId);
  if (!session || session.status === 'closed' || session.status === 'human_active') {
    return session;
  }

  const agents = await listAvailableAgents();
  if (!agents.length) return session;

  const agent = agents[0];
  const adminName = resolveCounsellorDisplayName(agent.name || agent.email);
  const claimed = await takeoverSession({
    sessionId,
    adminId: agent.id,
    adminName
  });
  if (!claimed) return findById(sessionId);

  if (!(await hasJoinSystemMessage(sessionId))) {
    await addMessage({
      sessionId,
      senderType: 'system',
      senderId: agent.id,
      senderName: adminName,
      content: `${adminName} joined the chat to assist you live.`,
      incrementAdminUnread: false
    });
  }
  return findById(sessionId);
}

function mapSession(row) {
  if (!row) return null;
  return {
    id: row.id,
    visitorSessionId: row.visitor_session_id,
    visitorName: row.visitor_name,
    visitorEmail: row.visitor_email,
    visitorPhone: row.visitor_phone,
    pagePath: row.page_path,
    courseSlug: row.course_slug,
    courseTitle: row.course_title,
    status: row.status,
    assignedAdminId: row.assigned_admin_id,
    assignedAdminName: row.assigned_admin_name,
    assignedAdminAvatar: row.assigned_admin_avatar || null,
    unreadForAdmin: Number(row.unread_for_admin || 0),
    idleNudgeSentAt: row.idle_nudge_sent_at || null,
    detailsRequestedAt: row.details_requested_at || null,
    lastMessagePreview: row.last_message_preview,
    lastMessageAt: row.last_message_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapMessage(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    sessionId: row.session_id,
    senderType: row.sender_type,
    senderId: row.sender_id,
    senderName: row.sender_name,
    content: row.content,
    createdAt: row.created_at
  };
}

async function findById(id) {
  await ensureChatTables();
  const rows = await query(`SELECT * FROM chat_sessions WHERE id = ? LIMIT 1`, [id]);
  return enrichSession(mapSession(rows[0]));
}

async function findActiveByVisitorSessionId(visitorSessionId) {
  await ensureChatTables();
  const rows = await query(
    `SELECT * FROM chat_sessions
     WHERE visitor_session_id = ?
     ORDER BY (status = 'closed') ASC, updated_at DESC
     LIMIT 1`,
    [visitorSessionId]
  );
  return enrichSession(mapSession(rows[0]));
}

async function openOrTouchSession({
  visitorSessionId,
  pagePath,
  courseSlug,
  courseTitle,
  visitorName,
  visitorEmail,
  visitorPhone
}) {
  await ensureChatTables();
  const existing = await findActiveByVisitorSessionId(visitorSessionId);

  if (existing && existing.status !== 'closed') {
    await query(
      `UPDATE chat_sessions
       SET page_path = COALESCE(?, page_path),
           course_slug = COALESCE(?, course_slug),
           course_title = COALESCE(?, course_title),
           visitor_name = COALESCE(?, visitor_name),
           visitor_email = COALESCE(?, visitor_email),
           visitor_phone = COALESCE(?, visitor_phone),
           updated_at = NOW()
       WHERE id = ?`,
      [
        pagePath || null,
        courseSlug || null,
        courseTitle || null,
        visitorName || null,
        visitorEmail || null,
        visitorPhone || null,
        existing.id
      ]
    );
    return findById(existing.id);
  }

  const id = randomUUID();
  const preview = courseTitle
    ? `Opened chat on ${courseTitle}`
    : pagePath
      ? `Opened chat on ${pagePath}`
      : 'Visitor opened live chat';

  await query(
    `INSERT INTO chat_sessions (
       id, visitor_session_id, visitor_name, visitor_email, visitor_phone,
       page_path, course_slug, course_title, status, unread_for_admin,
       last_message_preview, last_message_at, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ai_active', 1, ?, NOW(), NOW(), NOW())`,
    [
      id,
      visitorSessionId,
      visitorName || null,
      visitorEmail || null,
      visitorPhone || null,
      pagePath || null,
      courseSlug || null,
      courseTitle || null,
      preview.slice(0, 500)
    ]
  );

  return findById(id);
}

async function addMessage({
  sessionId,
  senderType,
  senderId = null,
  senderName = null,
  content,
  incrementAdminUnread = false
}) {
  await ensureChatTables();
  const result = await query(
    `INSERT INTO chat_messages (session_id, sender_type, sender_id, sender_name, content, created_at)
     VALUES (?, ?, ?, ?, ?, NOW())`,
    [sessionId, senderType, senderId, senderName, content]
  );

  const preview = String(content || '').replace(/\s+/g, ' ').trim().slice(0, 500);
  if (incrementAdminUnread) {
    await query(
      `UPDATE chat_sessions
       SET unread_for_admin = unread_for_admin + 1,
           idle_nudge_sent_at = NULL,
           last_message_preview = ?,
           last_message_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [preview, sessionId]
    );
  } else {
    await query(
      `UPDATE chat_sessions
       SET last_message_preview = ?,
           last_message_at = NOW(),
           updated_at = NOW()
       WHERE id = ?`,
      [preview, sessionId]
    );
  }

  const rows = await query(`SELECT * FROM chat_messages WHERE id = ? LIMIT 1`, [result.insertId]);
  return mapMessage(rows[0]);
}

async function listMessages(sessionId, afterId = 0, limit = 100) {
  await ensureChatTables();
  const rows = await query(
    `SELECT * FROM chat_messages
     WHERE session_id = ?
       AND id > ?
     ORDER BY id ASC
     LIMIT ?`,
    [sessionId, Number(afterId) || 0, Number(limit) || 100]
  );
  return rows.map(mapMessage);
}

async function listAdminSessions({ status, search, day, limit = 30, offset = 0 }) {
  await ensureChatTables();
  const filters = ['1 = 1'];
  const params = [];

  if (status && status !== 'all') {
    if (status === 'open') {
      filters.push("status != 'closed'");
    } else {
      filters.push('status = ?');
      params.push(status);
    }
  }

  // Date filter applies to Closed tab: that day's closed chats only (no day = all closed)
  if (status === 'closed' && day && day !== 'all') {
    filters.push('DATE(created_at) = ?');
    params.push(resolveSummaryDay(day));
  }

  if (search) {
    filters.push(
      '(visitor_name LIKE ? OR visitor_email LIKE ? OR visitor_phone LIKE ? OR course_title LIKE ? OR page_path LIKE ? OR last_message_preview LIKE ?)'
    );
    const term = `%${search}%`;
    params.push(term, term, term, term, term, term);
  }

  params.push(Number(limit) || 30, Number(offset) || 0);

  const rows = await query(
    `SELECT * FROM chat_sessions
     WHERE ${filters.join(' AND ')}
     ORDER BY (status = 'closed') ASC, unread_for_admin DESC, last_message_at DESC
     LIMIT ? OFFSET ?`,
    params
  );

  return rows.map(mapSession);
}

function resolveSummaryDay(day) {
  const raw = String(day || 'today').trim().toLowerCase();
  // Resolve "today"/"yesterday" in IST so the admin day report matches India calendar dates
  const yyyyMmDdIst = (d) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(d);
    const get = (type) => parts.find((p) => p.type === type)?.value || '00';
    return `${get('year')}-${get('month')}-${get('day')}`;
  };

  if (raw === 'yesterday') {
    const d = new Date();
    // Move ~1 day back then format in IST
    d.setTime(d.getTime() - 24 * 60 * 60 * 1000);
    return yyyyMmDdIst(d);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  return yyyyMmDdIst(new Date());
}

async function getAdminSummary(day = 'all') {
  await ensureChatTables();
  const hasDayFilter = day && day !== 'all' && String(day).trim() !== '';
  const dayKey = hasDayFilter ? resolveSummaryDay(day) : null;

  const rows = await query(`
    SELECT
      COALESCE(SUM(CASE WHEN status != 'closed' THEN unread_for_admin ELSE 0 END), 0) AS total_unread,
      SUM(CASE WHEN status != 'closed' THEN 1 ELSE 0 END) AS open_count,
      SUM(CASE WHEN status = 'ai_active' THEN 1 ELSE 0 END) AS ai_active_count,
      SUM(CASE WHEN status = 'waiting_for_agent' THEN 1 ELSE 0 END) AS waiting_count,
      SUM(CASE WHEN status = 'human_active' THEN 1 ELSE 0 END) AS human_active_count,
      SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count_all,
      MAX(CASE WHEN status != 'closed' THEN last_message_at ELSE NULL END) AS latest_activity_at
    FROM chat_sessions
  `);

  let dayTotalSessions = 0;
  let dayTotalUsers = 0;
  let closedCount = Number((rows[0] || {}).closed_count_all || 0);

  if (dayKey) {
    const dayRows = await query(
      `SELECT
         COUNT(*) AS total_sessions,
         COUNT(DISTINCT visitor_session_id) AS unique_users,
         SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count
       FROM chat_sessions
       WHERE DATE(created_at) = ?`,
      [dayKey]
    );
    const daySummary = dayRows[0] || {};
    dayTotalSessions = Number(daySummary.total_sessions || 0);
    dayTotalUsers = Number(daySummary.unique_users || 0);
    closedCount = Number(daySummary.closed_count || 0);
  }

  const latestRows = await query(`
    SELECT id, visitor_name, course_title, last_message_preview, last_message_at
    FROM chat_sessions
    WHERE status != 'closed'
    ORDER BY last_message_at DESC
    LIMIT 1
  `);

  const summary = rows[0] || {};
  const latest = latestRows[0] || null;

  return {
    totalUnread: Number(summary.total_unread || 0),
    openCount: Number(summary.open_count || 0),
    aiActiveCount: Number(summary.ai_active_count || 0),
    waitingCount: Number(summary.waiting_count || 0),
    humanActiveCount: Number(summary.human_active_count || 0),
    closedCount,
    day: dayKey,
    dayTotalUsers,
    dayTotalSessions,
    latestActivityAt: summary.latest_activity_at || null,
    latestSession: latest
      ? {
          id: latest.id,
          visitorName: latest.visitor_name,
          courseTitle: latest.course_title,
          lastMessagePreview: latest.last_message_preview,
          lastMessageAt: latest.last_message_at
        }
      : null
  };
}

async function takeoverSession({ sessionId, adminId, adminName }) {
  await ensureChatTables();
  const result = await query(
    `UPDATE chat_sessions
     SET status = 'human_active',
         assigned_admin_id = ?,
         assigned_admin_name = ?,
         waiting_since = NULL,
         wait_fallback_sent_at = NULL,
         unread_for_admin = 0,
         updated_at = NOW()
     WHERE id = ?
       AND status != 'closed'
       AND (assigned_admin_id IS NULL OR assigned_admin_id = ?)`,
    [adminId, adminName || 'Advisor', sessionId, adminId]
  );

  return result.affectedRows > 0;
}

async function releaseSession({ sessionId }) {
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET status = 'ai_active',
         assigned_admin_id = NULL,
         assigned_admin_name = NULL,
         updated_at = NOW()
     WHERE id = ?
       AND status != 'closed'`,
    [sessionId]
  );
  return findById(sessionId);
}

async function closeSession({ sessionId }) {
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET status = 'closed',
         unread_for_admin = 0,
         updated_at = NOW()
     WHERE id = ?`,
    [sessionId]
  );
  return findById(sessionId);
}

async function markReadByAdmin(sessionId) {
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET unread_for_admin = 0
     WHERE id = ?`,
    [sessionId]
  );
}

async function markDetailsRequested(sessionId) {
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET details_requested_at = NOW(),
         updated_at = NOW()
     WHERE id = ?`,
    [sessionId]
  );
  return findById(sessionId);
}

async function markWaitingForAgent(sessionId) {
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET status = 'waiting_for_agent',
         waiting_since = NOW(),
         wait_fallback_sent_at = NULL,
         unread_for_admin = unread_for_admin + 1,
         updated_at = NOW()
     WHERE id = ? AND status != 'closed'`,
    [sessionId]
  );
  return findById(sessionId);
}

async function updateSessionCourse(sessionId, { courseSlug, courseTitle }) {
  if (!sessionId || (!courseSlug && !courseTitle)) return;
  await ensureChatTables();
  await query(
    `UPDATE chat_sessions
     SET course_slug = COALESCE(?, course_slug),
         course_title = COALESCE(?, course_title),
         updated_at = NOW()
     WHERE id = ?`,
    [courseSlug || null, courseTitle || null, sessionId]
  );
}

async function hasJoinSystemMessage(sessionId) {
  await ensureChatTables();
  const rows = await query(
    `SELECT id FROM chat_messages
     WHERE session_id = ?
       AND sender_type = 'system'
       AND content LIKE '%joined the chat%'
     LIMIT 1`,
    [sessionId]
  );
  return rows.length > 0;
}

function extractSyllabusModules(rawSyllabus) {
  if (!rawSyllabus) return [];
  if (typeof rawSyllabus === 'string') {
    const trimmed = rawSyllabus.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) =>
              typeof item === 'string'
                ? item.trim()
                : String(item?.title || item?.name || item?.module || '').trim()
            )
            .filter(Boolean)
            .slice(0, 8);
        }
      } catch {
        // fall through to line split
      }
    }
    return trimmed
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
      .filter(Boolean)
      .slice(0, 8);
  }
  return [];
}

async function lookupCoursesForChat({ search, slug, limit = 8 }) {
  const filters = ['c.deleted_at IS NULL'];
  const params = [];

  if (slug && !search) {
    filters.push('c.slug = ?');
    params.push(slug);
  } else if (search) {
    const tokens = String(search)
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2)
      .slice(0, 4);
    if (tokens.length > 0) {
      const tokenClauses = tokens.map(
        () => '(c.title LIKE ? OR c.slug LIKE ? OR cat.title LIKE ?)'
      );
      filters.push(`(${tokenClauses.join(' AND ')})`);
      for (const token of tokens) {
        const like = `%${token}%`;
        params.push(like, like, like);
      }
    }
  }

  params.push(Number(limit) || 8);

  const courses = await query(
    `SELECT c.id, c.title, c.slug, c.subtitle, c.duration, c.live_projects,
            c.training_format, c.price, c.live_price, c.rating, c.total_learners,
            c.resources, c.assignments, c.syllabus, c.course_type,
            cat.title AS category_title
     FROM courses c
     LEFT JOIN categories cat ON cat.id = c.category_id AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY c.updated_at DESC
     LIMIT ?`,
    params
  );

  if (!courses.length) return [];

  const courseIds = courses.map((c) => c.id);
  const placeholders = courseIds.map(() => '?').join(',');
  const [batches, activeOffers] = await Promise.all([
    query(
      `SELECT id, course_id, name, start_date, end_date, timing, timezone, description, sort_order
       FROM upcoming_batches
       WHERE deleted_at IS NULL
         AND is_active = 1
         AND (course_id IN (${placeholders}) OR course_id IS NULL)
         AND (start_date IS NULL OR start_date > CURDATE())
       ORDER BY sort_order ASC, start_date ASC`,
      courseIds
    ),
    query(
      `SELECT id, course_id, price, live_price, message, from_date, to_date
       FROM course_offers
       WHERE deleted_at IS NULL
         AND CURDATE() BETWEEN DATE(from_date) AND DATE(to_date)
         AND (course_id IS NULL OR course_id IN (${placeholders}))
       ORDER BY created_at DESC`,
      courseIds
    )
  ]);

  const globalOfferRow = activeOffers.find((o) => !o.course_id) || null;
  const offerByCourse = new Map();
  for (const o of activeOffers) {
    if (o.course_id && !offerByCourse.has(o.course_id)) {
      offerByCourse.set(o.course_id, o);
    }
  }

  const calcOffer = (baseVal, pctVal) => {
    const base = Number(String(baseVal ?? '').replace(/[^0-9.]/g, ''));
    const pct = Number(pctVal);
    if (!Number.isFinite(base) || base <= 0) return { original: null, discounted: null, pct: null };
    if (Number.isFinite(pct) && pct > 0 && pct < 100) {
      return { original: Math.round(base), discounted: Math.round(base * (1 - pct / 100)), pct: Math.round(pct) };
    }
    return { original: Math.round(base), discounted: null, pct: null };
  };

  const mapBatch = (b) => ({
    id: b.id,
    name: b.name,
    startDate: b.start_date,
    endDate: b.end_date,
    timing: b.timing,
    timezone: b.timezone || 'IST',
    description: b.description || null
  });
  const globalBatches = batches.filter((b) => !b.course_id).map(mapBatch);
  const batchesByCourse = new Map();
  for (const c of courses) {
    const ownBatches = batches.filter((b) => b.course_id === c.id).map(mapBatch);
    batchesByCourse.set(c.id, [...ownBatches, ...globalBatches]);
  }

  const cleanVal = (v) => {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return !s || /^(null|undefined|n\/a|none|-)$/i.test(s) ? null : s;
  };
  const fmtDuration = (v) => {
    const c = cleanVal(v);
    if (!c) return null;
    return /^\d+$/.test(c) ? `${c} Hours` : c;
  };

  return courses.map((c) => {
    const offer = offerByCourse.get(c.id) || globalOfferRow || null;
    const liveCalc = calcOffer(c.live_price, offer?.live_price);
    const selfCalc = calcOffer(c.price, offer?.price);
    return {
      id: c.id,
      title: c.title,
      slug: c.slug,
      subtitle: cleanVal(c.subtitle),
      categoryTitle: cleanVal(c.category_title),
      duration: fmtDuration(c.duration),
      liveProjects: cleanVal(c.live_projects),
      trainingFormat: cleanVal(c.training_format) || 'Live Instructor-Led & Self-Paced',
      price: selfCalc.original,
      priceOffer: selfCalc.discounted,
      priceDiscountPct: selfCalc.pct,
      livePrice: liveCalc.original,
      livePriceOffer: liveCalc.discounted,
      liveDiscountPct: liveCalc.pct,
      rating: c.rating ?? null,
      totalLearners: c.total_learners ?? null,
      resources: cleanVal(c.resources),
      assignments: cleanVal(c.assignments),
      courseType: cleanVal(c.course_type),
      modules: extractSyllabusModules(c.syllabus),
      upcomingBatches: batchesByCourse.get(c.id) || []
    };
  });
}

let lastIdleSweepAt = 0;
const IDLE_SWEEP_INTERVAL_MS = 10_000;
const WAIT_FALLBACK_SECONDS = 45; // 45 seconds waiting for counselor
const IDLE_NUDGE_SECONDS = 150; // 2.5 minutes
const IDLE_CLOSE_AFTER_NUDGE_SECONDS = 150; // 2.5 minutes after nudge

async function processIdleSessions() {
  const now = Date.now();
  if (now - lastIdleSweepAt < IDLE_SWEEP_INTERVAL_MS) return;
  lastIdleSweepAt = now;

  await ensureChatTables();

  // 0. If visitor requested an advisor and no one took over within 45s, post a polite fallback
  const waitingTooLong = await query(
    `SELECT id FROM chat_sessions
     WHERE status = 'waiting_for_agent'
       AND waiting_since IS NOT NULL
       AND wait_fallback_sent_at IS NULL
       AND TIMESTAMPDIFF(SECOND, waiting_since, NOW()) >= ?
     LIMIT 25`,
    [WAIT_FALLBACK_SECONDS]
  );

  for (const row of waitingTooLong) {
    await query(
      `UPDATE chat_sessions
       SET wait_fallback_sent_at = NOW()
       WHERE id = ? AND status = 'waiting_for_agent' AND wait_fallback_sent_at IS NULL`,
      [row.id]
    );
    await query(
      `INSERT INTO chat_messages (session_id, sender_type, sender_name, content, created_at)
       VALUES (?, 'ai', 'Learning Consultant', ?, NOW())`,
      [
        row.id,
        "Sorry for the wait — our advisors are currently assisting other learners. In the meantime, feel free to ask me anything about courses, fees, or upcoming batches, and an advisor will join as soon as they're free!"
      ]
    );
  }

  // 1. Send idle check-in nudge after 2.5 minutes of inactivity
  const toNudge = await query(
    `SELECT id FROM chat_sessions
     WHERE status != 'closed'
       AND idle_nudge_sent_at IS NULL
       AND TIMESTAMPDIFF(SECOND, last_message_at, NOW()) >= ?
     LIMIT 25`,
    [IDLE_NUDGE_SECONDS]
  );

  for (const row of toNudge) {
    await query(
      `UPDATE chat_sessions
       SET idle_nudge_sent_at = NOW()
       WHERE id = ? AND idle_nudge_sent_at IS NULL AND status != 'closed'`,
      [row.id]
    );
    await query(
      `INSERT INTO chat_messages (session_id, sender_type, sender_name, content, created_at)
       VALUES (?, 'system', 'System', ?, NOW())`,
      [row.id, 'Are you still exploring? Let us know if you have any more questions!']
    );
  }

  // 2. Auto-close sessions with no response 2.5 minutes after the nudge
  const toClose = await query(
    `SELECT id FROM chat_sessions
     WHERE status != 'closed'
       AND idle_nudge_sent_at IS NOT NULL
       AND TIMESTAMPDIFF(SECOND, idle_nudge_sent_at, NOW()) >= ?
     LIMIT 25`,
    [IDLE_CLOSE_AFTER_NUDGE_SECONDS]
  );

  for (const row of toClose) {
    await query(
      `UPDATE chat_sessions
       SET status = 'closed',
           unread_for_admin = 0,
           last_message_preview = 'Chat closed due to inactivity',
           updated_at = NOW()
       WHERE id = ? AND status != 'closed'`,
      [row.id]
    );
    await query(
      `INSERT INTO chat_messages (session_id, sender_type, sender_name, content, created_at)
       VALUES (?, 'system', 'System', ?, NOW())`,
      [row.id, 'This chat was closed due to inactivity. You can start a new chat anytime!']
    );
  }
}

module.exports = {
  ensureChatTables,
  findById,
  findActiveByVisitorSessionId,
  openOrTouchSession,
  addMessage,
  listMessages,
  listAdminSessions,
  getAdminSummary,
  takeoverSession,
  releaseSession,
  closeSession,
  markReadByAdmin,
  markDetailsRequested,
  markWaitingForAgent,
  updateSessionCourse,
  hasJoinSystemMessage,
  lookupCoursesForChat,
  processIdleSessions,
  setAgentPresence,
  heartbeatAgentPresence,
  getAgentPresence,
  listAvailableAgents,
  listAdvisorAvatars,
  autoAssignAvailableAgent,
  releaseAgentLiveChats
};
