const { query } = require('../db/mysql');

function mapUserColumns(user) {
  if (!user) {
    return null;
  }

  const roles = user.roles ? String(user.roles).split(',').filter(Boolean) : [];

  return {
    id: user.id,
    name: user.name,
    firstName: user.first_name,
    middleName: user.middle_name,
    lastName: user.last_name,
    status: user.status,
    email: user.email,
    phone: user.phone,
    avatar: user.avatar,
    socialId: user.social_id,
    socialType: user.social_type,
    linkedinUrl: user.linkedin_url,
    emailVerifiedAt: user.email_verified_at,
    roles,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  };
}

async function findAll({ page, limit, search, sortBy, sortOrder } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (safePage - 1) * safeLimit;

  const whereClauses = ['u.deleted_at IS NULL'];
  const params = [];

  if (search && String(search).trim()) {
    const like = `%${String(search).trim()}%`;
    whereClauses.push('(u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)');
    params.push(like, like, like);
  }

  const whereSql = whereClauses.join(' AND ');

  const allowedSortCols = {
    createdAt: 'u.created_at',
    created_at: 'u.created_at',
    updatedAt: 'u.updated_at',
    name: 'u.name',
    email: 'u.email',
    id: 'u.id'
  };
  const orderCol = allowedSortCols[sortBy] || 'u.created_at';
  const orderDir = String(sortOrder || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

  const countRows = await query(
    `SELECT COUNT(*) AS total FROM users u WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const userRows = await query(
    `SELECT u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
            u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url,
            u.email_verified_at, u.created_at, u.updated_at
     FROM users u
     WHERE ${whereSql}
     ORDER BY ${orderCol} ${orderDir}
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  if (userRows.length === 0) {
    return {
      items: [],
      pagination: {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.max(1, Math.ceil(total / safeLimit))
      }
    };
  }

  const userIds = userRows.map((u) => u.id);
  const placeholders = userIds.map(() => '?').join(',');
  const roleRows = await query(
    `SELECT ur.user_id, r.name AS role_name
     FROM user_roles ur
     INNER JOIN roles r
       ON r.id = ur.role_id
      AND r.deleted_at IS NULL
      AND (r.is_deleted IS NULL OR r.is_deleted = 0)
     WHERE ur.user_id IN (${placeholders})
       AND ur.deleted_at IS NULL
       AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)`,
    userIds
  );

  const rolesByUserId = new Map();
  for (const row of roleRows) {
    if (!rolesByUserId.has(row.user_id)) {
      rolesByUserId.set(row.user_id, []);
    }
    const list = rolesByUserId.get(row.user_id);
    if (row.role_name && !list.includes(row.role_name)) {
      list.push(row.role_name);
    }
  }

  const items = userRows.map((u) =>
    mapUserColumns({
      ...u,
      roles: (rolesByUserId.get(u.id) || []).join(',')
    })
  );

  return {
    items,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit))
    }
  };
}

async function findById(id) {
  const rows = await query(
    `SELECT u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
            u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at,
            GROUP_CONCAT(DISTINCT r.name ORDER BY r.name SEPARATOR ',') AS roles
     FROM users u
     LEFT JOIN user_roles ur
       ON ur.user_id = u.id
      AND ur.deleted_at IS NULL
      AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     LEFT JOIN roles r
       ON r.id = ur.role_id
      AND r.deleted_at IS NULL
      AND (r.is_deleted IS NULL OR r.is_deleted = 0)
     WHERE u.id = ?
       AND u.deleted_at IS NULL
     GROUP BY u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
              u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at
     LIMIT 1`,
    [id]
  );

  return mapUserColumns(rows[0]);
}

async function findByEmail(email) {
  const rows = await query(
    `SELECT u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
            u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at,
            GROUP_CONCAT(DISTINCT r.name ORDER BY r.name SEPARATOR ',') AS roles
     FROM users u
     LEFT JOIN user_roles ur
       ON ur.user_id = u.id
      AND ur.deleted_at IS NULL
      AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     LEFT JOIN roles r
       ON r.id = ur.role_id
      AND r.deleted_at IS NULL
      AND (r.is_deleted IS NULL OR r.is_deleted = 0)
     WHERE u.email = ?
       AND u.deleted_at IS NULL
     GROUP BY u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
              u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at
     ORDER BY u.created_at DESC
     LIMIT 1`,
    [email]
  );

  return mapUserColumns(rows[0]);
}

async function findForAuthByEmail(email) {
  const rows = await query(
    `SELECT u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
            u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.password, u.created_at, u.updated_at,
            GROUP_CONCAT(DISTINCT r.name ORDER BY r.name SEPARATOR ',') AS roles
     FROM users u
     LEFT JOIN user_roles ur
       ON ur.user_id = u.id
      AND ur.deleted_at IS NULL
      AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     LEFT JOIN roles r
       ON r.id = ur.role_id
      AND r.deleted_at IS NULL
      AND (r.is_deleted IS NULL OR r.is_deleted = 0)
     WHERE u.email = ?
       AND u.deleted_at IS NULL
       AND u.password LIKE '$2%'
     GROUP BY u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
              u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.password, u.created_at, u.updated_at
     ORDER BY u.created_at DESC
     LIMIT 1`,
    [email]
  );

  const user = rows[0];

  if (!user) {
    return null;
  }

  return {
    ...mapUserColumns(user),
    password: user.password
  };
}

async function findBySocial(provider, socialId) {
  const rows = await query(
    `SELECT u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
            u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at,
            GROUP_CONCAT(DISTINCT r.name ORDER BY r.name SEPARATOR ',') AS roles
     FROM users u
     LEFT JOIN user_roles ur
       ON ur.user_id = u.id
      AND ur.deleted_at IS NULL
      AND (ur.is_deleted IS NULL OR ur.is_deleted = 0)
     LEFT JOIN roles r
       ON r.id = ur.role_id
      AND r.deleted_at IS NULL
      AND (r.is_deleted IS NULL OR r.is_deleted = 0)
     WHERE u.social_type = ?
       AND u.social_id = ?
       AND u.deleted_at IS NULL
     GROUP BY u.id, u.name, u.first_name, u.middle_name, u.last_name, u.status,
              u.email, u.phone, u.avatar, u.social_id, u.social_type, u.linkedin_url, u.email_verified_at, u.created_at, u.updated_at
     ORDER BY u.created_at DESC
     LIMIT 1`,
    [provider, socialId]
  );

  return mapUserColumns(rows[0]);
}

async function findRoleByName(name) {
  const rows = await query(
    `SELECT id, name
     FROM roles
     WHERE name = ?
       AND deleted_at IS NULL
       AND (is_deleted IS NULL OR is_deleted = 0)
     LIMIT 1`,
    [name]
  );

  return rows[0] || null;
}

async function create({
  id,
  name,
  firstName,
  lastName,
  email,
  phone,
  status,
  password,
  avatar,
  socialId,
  socialType,
  linkedinUrl,
  emailVerifiedAt,
  createdBy
}) {
  await query(
    `INSERT INTO users (
       id, name, first_name, last_name, status, email, phone, password,
       avatar, social_id, social_type, linkedin_url, email_verified_at, created_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      name,
      firstName || null,
      lastName || null,
      status,
      email,
      phone || null,
      password,
      avatar || null,
      socialId || null,
      socialType || null,
      linkedinUrl || null,
      emailVerifiedAt || null,
      createdBy
    ]
  );

  return id;
}

async function assignRole({ userId, roleId, actorId }) {
  await query(
    `INSERT INTO user_roles (
       user_id, role_id, updated_by, created_at, updated_at
     ) VALUES (?, ?, ?, NOW(), NOW())`,
    [userId, roleId, actorId]
  );
}

async function replaceRoles({ userId, roleIds, actorId }) {
  await query(
    `UPDATE user_roles
     SET is_deleted = 1,
         deleted_at = NOW(),
         deleted_by = ?
     WHERE user_id = ?
       AND deleted_at IS NULL`,
    [actorId, userId]
  );

  for (const roleId of roleIds) {
    await assignRole({ userId, roleId, actorId });
  }
}

async function update(id, payload) {
  const fields = [];
  const values = [];

  if (payload.name !== undefined) {
    fields.push('name = ?');
    values.push(payload.name);
  }

  if (payload.email !== undefined) {
    fields.push('email = ?');
    values.push(payload.email);
  }

  if (payload.firstName !== undefined) {
    fields.push('first_name = ?');
    values.push(payload.firstName);
  }

  if (payload.lastName !== undefined) {
    fields.push('last_name = ?');
    values.push(payload.lastName);
  }

  if (payload.phone !== undefined) {
    fields.push('phone = ?');
    values.push(payload.phone);
  }

  if (payload.avatar !== undefined) {
    fields.push('avatar = ?');
    values.push(payload.avatar);
  }

  if (payload.socialId !== undefined) {
    fields.push('social_id = ?');
    values.push(payload.socialId);
  }

  if (payload.socialType !== undefined) {
    fields.push('social_type = ?');
    values.push(payload.socialType);
  }

  if (payload.emailVerifiedAt !== undefined) {
    fields.push('email_verified_at = ?');
    values.push(payload.emailVerifiedAt);
  }

  if (payload.status !== undefined) {
    fields.push('status = ?');
    values.push(payload.status);
  }

  if (payload.password !== undefined) {
    fields.push('password = ?');
    values.push(payload.password);
  }

  if (payload.updatedBy !== undefined) {
    fields.push('updated_by = ?');
    values.push(payload.updatedBy);
  }

  if (payload.linkedinUrl !== undefined) {
    fields.push('linkedin_url = ?');
    values.push(payload.linkedinUrl);
  }

  if (!fields.length) {
    return false;
  }

  values.push(id);
  await query(
    `UPDATE users
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return true;
}

async function softDelete(id, actorId) {
  const result = await query(
    `UPDATE users
     SET deleted_at = NOW(),
         deleted_by = ?,
         updated_by = ?,
         updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [actorId, actorId, id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  findByEmail,
  findForAuthByEmail,
  findBySocial,
  findRoleByName,
  create,
  assignRole,
  replaceRoles,
  update,
  softDelete
};
