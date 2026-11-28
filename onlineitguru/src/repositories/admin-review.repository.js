const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function findById(id) {
  const rows = await query(
    `SELECT cr.id, cr.course_id, cr.user_id, cr.user_name, cr.rating, cr.review, cr.status,
            cr.created_at, cr.updated_at, c.title AS course_title, c.slug AS course_slug
     FROM course_reviews cr
     LEFT JOIN courses c
       ON c.id = cr.course_id
      AND c.deleted_at IS NULL
     WHERE cr.id = ?
       AND cr.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function list({ search, categorySlug, limit, offset }) {
  const filters = ['cr.deleted_at IS NULL'];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(cr.user_name LIKE ? OR cr.review LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT cr.id, cr.course_id, cr.user_id, cr.user_name, cr.rating, cr.review, cr.status,
            cr.created_at, cr.updated_at, c.title AS course_title, c.slug AS course_slug
     FROM course_reviews cr
     LEFT JOIN courses c
       ON c.id = cr.course_id
      AND c.deleted_at IS NULL
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY cr.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search, categorySlug }) {
  const filters = ['cr.deleted_at IS NULL'];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(cr.user_name LIKE ? OR cr.review LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM course_reviews cr
     LEFT JOIN courses c
       ON c.id = cr.course_id
      AND c.deleted_at IS NULL
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO course_reviews (
       id, course_id, user_id, user_name, rating, review, status, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.courseId,
      payload.userId || null,
      payload.userName,
      payload.rating,
      payload.review,
      payload.status || 'approved'
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];

  if (payload.courseId !== undefined) {
    fields.push('course_id = ?');
    values.push(payload.courseId);
  }

  if (payload.userId !== undefined) {
    fields.push('user_id = ?');
    values.push(payload.userId || null);
  }

  if (payload.userName !== undefined) {
    fields.push('user_name = ?');
    values.push(payload.userName);
  }

  if (payload.rating !== undefined) {
    fields.push('rating = ?');
    values.push(payload.rating);
  }

  if (payload.review !== undefined) {
    fields.push('review = ?');
    values.push(payload.review);
  }

  if (payload.status !== undefined) {
    fields.push('status = ?');
    values.push(payload.status);
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE course_reviews
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE course_reviews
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
