const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

let subtitleColumnChecked = false;
async function ensureSubtitleColumn() {
  if (subtitleColumnChecked) return;
  try {
    await query(`ALTER TABLE categories ADD COLUMN subtitle TEXT NULL`);
    console.log('[Category Repo] Successfully added missing subtitle column to categories table');
  } catch (err) {
    // Column already exists or schema updated
  }
  subtitleColumnChecked = true;
}

async function list({ search, limit, offset }) {
  await ensureSubtitleColumn();
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, title, subtitle, category_id, description, image, slug, position, created_by, updated_by, created_at, updated_at
     FROM categories
     WHERE ${filters.join(' AND ')}
     ORDER BY position ASC, updated_at DESC, created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM categories
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findById(id) {
  await ensureSubtitleColumn();
  const rows = await query(
    `SELECT id, title, subtitle, category_id, description, image, slug, position, created_by, updated_by, created_at, updated_at
     FROM categories
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function create(payload) {
  await ensureSubtitleColumn();
  const id = randomUUID();

  await query(
    `INSERT INTO categories (
       id, title, subtitle, category_id, description, image, slug, position, created_by, updated_by, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.title || null,
      payload.subtitle || null,
      payload.categoryId || null,
      payload.description || null,
      payload.image || null,
      payload.slug || null,
      payload.position ?? null,
      payload.createdBy || null,
      payload.updatedBy || null
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  await ensureSubtitleColumn();
  const fields = [];
  const values = [];

  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title || null);
  }

  if (payload.subtitle !== undefined) {
    fields.push('subtitle = ?');
    values.push(payload.subtitle || null);
  }

  if (payload.categoryId !== undefined) {
    fields.push('category_id = ?');
    values.push(payload.categoryId || null);
  }

  if (payload.description !== undefined) {
    fields.push('description = ?');
    values.push(payload.description || null);
  }

  if (payload.image !== undefined) {
    fields.push('image = ?');
    values.push(payload.image || null);
  }

  if (payload.slug !== undefined) {
    fields.push('slug = ?');
    values.push(payload.slug || null);
  }

  if (payload.position !== undefined) {
    fields.push('position = ?');
    values.push(payload.position ?? null);
  }

  if (payload.updatedBy !== undefined) {
    fields.push('updated_by = ?');
    values.push(payload.updatedBy || null);
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE categories
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE categories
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
