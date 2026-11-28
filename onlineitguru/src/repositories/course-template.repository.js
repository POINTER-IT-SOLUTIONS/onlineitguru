const { query } = require('../db/mysql');

async function list() {
  return query(
    `SELECT id, title, data, created_at, updated_at
     FROM course_templates
     WHERE deleted_at IS NULL
     ORDER BY updated_at DESC, created_at DESC`
  );
}

async function findById(id) {
  const rows = await query(
    `SELECT id, title, data, created_at, updated_at
     FROM course_templates
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function update(id, payload) {
  const fields = [];
  const values = [];

  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title);
  }

  if (payload.data !== undefined) {
    fields.push('data = ?');
    values.push(payload.data);
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE course_templates
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

module.exports = {
  list,
  findById,
  update
};
