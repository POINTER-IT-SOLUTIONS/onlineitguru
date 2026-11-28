const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

const contentTableMap = {
  posts: {
    table: 'posts',
    publishedColumn: 'posted_at',
    categoryColumn: 'category_id'
  },
  tutorials: {
    table: 'tutorials',
    publishedColumn: 'published_at',
    categoryColumn: 'category_id'
  },
  'interview-questions': {
    table: 'interview_questions',
    publishedColumn: 'published_at',
    categoryColumn: 'category_id'
  },
  pages: {
    table: 'pages',
    publishedColumn: 'published_at',
    categoryColumn: null
  }
};

function getContentConfig(type) {
  return contentTableMap[type];
}

async function findContentById(type, id) {
  const config = getContentConfig(type);
  const featureImageSelect = config.categoryColumn ? 'feature_image,' : 'NULL AS feature_image,';
  const categorySelect = config.categoryColumn ? ', category_id' : ', NULL AS category_id';

  const rows = await query(
    `SELECT id, title, slug, ${featureImageSelect} keywords, content, ${config.publishedColumn} AS published_at,
            created_at, updated_at${categorySelect}
     FROM ${config.table}
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function findContentBySlug(type, slug) {
  const config = getContentConfig(type);
  const rows = await query(
    `SELECT id, slug
     FROM ${config.table}
     WHERE slug = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
}

async function listContent(type, { search, limit, offset }) {
  const config = getContentConfig(type);
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  const featureImageSelect = config.categoryColumn ? 'feature_image,' : 'NULL AS feature_image,';
  const categorySelect = config.categoryColumn ? ', category_id' : ', NULL AS category_id';

  return query(
    `SELECT id, title, slug, ${featureImageSelect} keywords, content, ${config.publishedColumn} AS published_at,
            created_at, updated_at${categorySelect}
     FROM ${config.table}
     WHERE ${filters.join(' AND ')}
     ORDER BY COALESCE(${config.publishedColumn}, created_at) DESC, created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countContent(type, { search }) {
  const config = getContentConfig(type);
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM ${config.table}
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function createContent(type, payload) {
  const config = getContentConfig(type);
  const id = randomUUID();

  if (config.categoryColumn) {
    await query(
      `INSERT INTO ${config.table} (
         id, title, slug, feature_image, ${config.categoryColumn}, keywords, content, ${config.publishedColumn},
         created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        id,
        payload.title,
        payload.slug,
        payload.featureImage,
        payload.categoryId || null,
        payload.keywords || null,
        payload.content,
        payload.publishedAt || null
      ]
    );
  } else {
    await query(
      `INSERT INTO ${config.table} (
         id, title, slug, keywords, content, ${config.publishedColumn}, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [id, payload.title, payload.slug, payload.keywords || null, payload.content, payload.publishedAt || null]
    );
  }

  return findContentById(type, id);
}

async function updateContent(type, id, payload) {
  const config = getContentConfig(type);
  const fields = [];
  const values = [];

  if (payload.title !== undefined) {
    fields.push('title = ?');
    values.push(payload.title);
  }

  if (payload.slug !== undefined) {
    fields.push('slug = ?');
    values.push(payload.slug);
  }

  if (payload.featureImage !== undefined && config.categoryColumn) {
    fields.push('feature_image = ?');
    values.push(payload.featureImage || null);
  }

  if (payload.categoryId !== undefined && config.categoryColumn) {
    fields.push(`${config.categoryColumn} = ?`);
    values.push(payload.categoryId || null);
  }

  if (payload.keywords !== undefined) {
    fields.push('keywords = ?');
    values.push(payload.keywords || null);
  }

  if (payload.content !== undefined) {
    fields.push('content = ?');
    values.push(payload.content);
  }

  if (payload.publishedAt !== undefined) {
    fields.push(`${config.publishedColumn} = ?`);
    values.push(payload.publishedAt || null);
  }

  if (!fields.length) {
    return findContentById(type, id);
  }

  values.push(id);

  await query(
    `UPDATE ${config.table}
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findContentById(type, id);
}

async function deleteContent(type, id) {
  const config = getContentConfig(type);
  const result = await query(
    `UPDATE ${config.table}
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

module.exports = {
  getContentConfig,
  findContentById,
  findContentBySlug,
  listContent,
  countContent,
  createContent,
  updateContent,
  deleteContent
};
