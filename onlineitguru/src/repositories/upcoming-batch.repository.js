const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

const selectColumns = `
  ub.id, ub.course_id, ub.name, ub.start_date, ub.end_date, ub.timing, ub.timezone,
  ub.description, ub.sort_order, ub.is_active, ub.created_at, ub.updated_at,
  c.title AS course_title, c.slug AS course_slug
`;

function getListFilters({ search, courseId, isActive, publicOnly = false }) {
  const filters = ['ub.deleted_at IS NULL'];
  const params = [];

  if (publicOnly) {
    filters.push('ub.is_active = 1');
  } else if (isActive !== undefined) {
    filters.push('ub.is_active = ?');
    params.push(isActive ? 1 : 0);
  }

  if (courseId) {
    filters.push('ub.course_id = ?');
    params.push(courseId);
  }

  if (search) {
    filters.push('(ub.name LIKE ? OR ub.description LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  return { filters, params };
}

async function findById(id) {
  const rows = await query(
    `SELECT ${selectColumns}
     FROM upcoming_batches ub
     LEFT JOIN courses c
       ON c.id = ub.course_id
      AND c.deleted_at IS NULL
     WHERE ub.id = ?
       AND ub.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function list({ search, courseId, isActive, publicOnly = false, limit, offset }) {
  const { filters, params } = getListFilters({ search, courseId, isActive, publicOnly });
  params.push(limit, offset);

  return query(
    `SELECT ${selectColumns}
     FROM upcoming_batches ub
     LEFT JOIN courses c
       ON c.id = ub.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY ub.sort_order ASC, ub.start_date IS NULL ASC, ub.start_date ASC, ub.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search, courseId, isActive, publicOnly = false }) {
  const { filters, params } = getListFilters({ search, courseId, isActive, publicOnly });

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM upcoming_batches ub
     LEFT JOIN courses c
       ON c.id = ub.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO upcoming_batches (
       id, course_id, name, start_date, end_date, timing, timezone, description,
       sort_order, is_active, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.courseId || null,
      payload.name,
      payload.startDate || null,
      payload.endDate || null,
      payload.timing || null,
      payload.timezone || 'Asia/Kolkata',
      payload.description || null,
      payload.sortOrder !== undefined ? payload.sortOrder : 0,
      payload.isActive === undefined || payload.isActive ? 1 : 0
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];
  const fieldMap = {
    courseId: 'course_id',
    name: 'name',
    startDate: 'start_date',
    endDate: 'end_date',
    timing: 'timing',
    timezone: 'timezone',
    description: 'description',
    sortOrder: 'sort_order',
    isActive: 'is_active'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(key === 'isActive' ? (payload[key] ? 1 : 0) : payload[key]);
    }
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE upcoming_batches
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE upcoming_batches
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  findById,
  list,
  count,
  create,
  update,
  remove
};
