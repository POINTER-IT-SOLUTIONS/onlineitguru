const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function list({ search, limit, offset }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR code LIKE ? OR views LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    params.push(`%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, title, code, views, form, description, type, content, section_id, fields, created_at, updated_at
     FROM sections
     WHERE ${filters.join(' AND ')}
     ORDER BY updated_at DESC, created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR code LIKE ? OR views LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    params.push(`%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM sections
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findById(id) {
  const rows = await query(
    `SELECT id, title, code, views, form, description, type, content, section_id, fields, created_at, updated_at
     FROM sections
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO sections (
       id, title, code, views, form, description, type, content, section_id, fields, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.title || null,
      payload.code || null,
      payload.views ?? payload.view ?? null,
      payload.form || null,
      payload.description || null,
      payload.type || null,
      payload.content || null,
      payload.sectionId || null,
      payload.fields || null
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];

  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title || null);
  }

  if (payload.code !== undefined) {
    fields.push('code = ?');
    values.push(payload.code || null);
  }

  if (payload.views !== undefined || payload.view !== undefined) {
    fields.push('views = ?');
    values.push(payload.views ?? payload.view ?? null);
  }

  if (payload.form !== undefined) {
    fields.push('form = ?');
    values.push(payload.form || null);
  }

  if (payload.description !== undefined) {
    fields.push('description = ?');
    values.push(payload.description || null);
  }

  if (payload.type !== undefined) {
    fields.push('type = ?');
    values.push(payload.type || null);
  }

  if (payload.content !== undefined) {
    fields.push('content = ?');
    values.push(payload.content || null);
  }

  if (payload.sectionId !== undefined) {
    fields.push('section_id = ?');
    values.push(payload.sectionId || null);
  }

  if (payload.fields !== undefined) {
    fields.push('fields = ?');
    values.push(payload.fields || null);
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE sections
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE sections
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  list,
  count,
  findById,
  create,
  update,
  remove
};
