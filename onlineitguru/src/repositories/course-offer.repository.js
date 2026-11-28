const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function findById(id, options = {}) {
  const filters = ['co.id = ?', 'co.deleted_at IS NULL'];
  const params = [id];

  if (options.publicOnly) {
    filters.push('CURDATE() BETWEEN co.from_date AND co.to_date');
  }

  const rows = await query(
    `SELECT co.id, co.course_id, co.from_date, co.to_date, co.price, co.live_price,
            co.message, co.created_at, co.updated_at,
            c.title AS course_title, c.slug AS course_slug
     FROM course_offers co
     LEFT JOIN courses c
       ON c.id = co.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     LIMIT 1`,
    params
  );

  return rows[0] || null;
}

async function list({ search, courseId, publicOnly = false, limit, offset }) {
  const filters = ['co.deleted_at IS NULL'];
  const params = [];

  if (publicOnly) {
    filters.push('CURDATE() BETWEEN co.from_date AND co.to_date');
  }

  if (courseId) {
    filters.push('co.course_id = ?');
    params.push(courseId);
  }

  if (search) {
    filters.push('(co.message LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT co.id, co.course_id, co.from_date, co.to_date, co.price, co.live_price,
            co.message, co.created_at, co.updated_at,
            c.title AS course_title, c.slug AS course_slug
     FROM course_offers co
     LEFT JOIN courses c
       ON c.id = co.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY co.from_date DESC, co.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search, courseId, publicOnly = false }) {
  const filters = ['co.deleted_at IS NULL'];
  const params = [];

  if (publicOnly) {
    filters.push('CURDATE() BETWEEN co.from_date AND co.to_date');
  }

  if (courseId) {
    filters.push('co.course_id = ?');
    params.push(courseId);
  }

  if (search) {
    filters.push('(co.message LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM course_offers co
     LEFT JOIN courses c
       ON c.id = co.course_id
      AND c.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO course_offers (
       id, course_id, from_date, to_date, price, live_price, message, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.courseId || null,
      payload.fromDate,
      payload.toDate,
      payload.price,
      payload.livePrice !== undefined ? payload.livePrice : null,
      payload.message || null
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];
  const fieldMap = {
    courseId: 'course_id',
    fromDate: 'from_date',
    toDate: 'to_date',
    price: 'price',
    livePrice: 'live_price',
    message: 'message'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(payload[key] === undefined ? null : payload[key]);
    }
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE course_offers
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
     values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE course_offers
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
