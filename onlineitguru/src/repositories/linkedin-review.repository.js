const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function listPublic({ featured, limit, offset }) {
  const filters = ["(status = 'active' OR status = 'approved')", 'deleted_at IS NULL'];
  const params = [];

  if (featured !== undefined) {
    filters.push('is_featured = ?');
    params.push(featured ? 1 : 0);
  }

  params.push(limit, offset);

  return query(
    `SELECT *
     FROM linkedin_reviews
     WHERE ${filters.join(' AND ')}
     ORDER BY is_featured DESC, position ASC, COALESCE(posted_at, created_at) DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countPublic({ featured }) {
  const filters = ["(status = 'active' OR status = 'approved')", 'deleted_at IS NULL'];
  const params = [];

  if (featured !== undefined) {
    filters.push('is_featured = ?');
    params.push(featured ? 1 : 0);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM linkedin_reviews
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findById(id) {
  const rows = await query(
    `SELECT *
     FROM linkedin_reviews
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function findByLinkedinSourceId(linkedinSourceId) {
  const rows = await query(
    `SELECT *
     FROM linkedin_reviews
     WHERE linkedin_source_id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [linkedinSourceId]
  );

  return rows[0] || null;
}

async function listAdmin({ search, status, limit, offset }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(reviewer_name LIKE ? OR reviewer_headline LIKE ? OR review_text LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status) {
    filters.push('status = ?');
    params.push(status);
  }

  params.push(limit, offset);

  return query(
    `SELECT *
     FROM linkedin_reviews
     WHERE ${filters.join(' AND ')}
     ORDER BY position ASC, updated_at DESC, created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countAdmin({ search, status }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(reviewer_name LIKE ? OR reviewer_headline LIKE ? OR review_text LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status) {
    filters.push('status = ?');
    params.push(status);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM linkedin_reviews
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function create(payload) {
  const id = randomUUID();

  await query(
    `INSERT INTO linkedin_reviews (
       id, reviewer_name, reviewer_headline, reviewer_profile_url, reviewer_avatar_url,
       review_text, rating, review_url, posted_at, source, status, is_featured,
       position, linkedin_source_id, raw_data, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.reviewerName,
      payload.reviewerHeadline || null,
      payload.reviewerProfileUrl || null,
      payload.reviewerAvatarUrl || null,
      payload.reviewText,
      payload.rating ?? null,
      payload.reviewUrl || null,
      payload.postedAt || null,
      payload.source || 'linkedin',
      payload.status || 'active',
      payload.isFeatured ? 1 : 0,
      payload.position ?? 0,
      payload.linkedinSourceId || null,
      payload.rawData || null
    ]
  );

  return findById(id);
}

async function update(id, payload) {
  const fields = [];
  const values = [];
  const fieldMap = {
    reviewerName: 'reviewer_name',
    reviewerHeadline: 'reviewer_headline',
    reviewerProfileUrl: 'reviewer_profile_url',
    reviewerAvatarUrl: 'reviewer_avatar_url',
    reviewText: 'review_text',
    rating: 'rating',
    reviewUrl: 'review_url',
    postedAt: 'posted_at',
    source: 'source',
    status: 'status',
    isFeatured: 'is_featured',
    position: 'position',
    linkedinSourceId: 'linkedin_source_id',
    rawData: 'raw_data'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (payload[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(key === 'isFeatured' ? (payload[key] ? 1 : 0) : payload[key]);
    }
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE linkedin_reviews
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE linkedin_reviews
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

async function upsertFromLinkedin(payload) {
  const existing = await findByLinkedinSourceId(payload.linkedinSourceId);

  if (existing) {
    return update(existing.id, payload);
  }

  return create(payload);
}

async function saveOauthToken(payload) {
  const { randomUUID } = require('crypto');
  const id = randomUUID();

  await query(
    `INSERT INTO linkedin_oauth_tokens (
       id, provider, access_token, refresh_token, scope, expires_at, refresh_expires_at,
       created_at, updated_at
     ) VALUES (?, 'linkedin', ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.accessToken,
      payload.refreshToken || null,
      payload.scope || null,
      payload.expiresAt || null,
      payload.refreshExpiresAt || null
    ]
  );

  return id;
}

async function findLatestOauthToken() {
  const rows = await query(
    `SELECT *
     FROM linkedin_oauth_tokens
     WHERE provider = 'linkedin'
     ORDER BY created_at DESC
     LIMIT 1`
  );

  return rows[0] || null;
}

module.exports = {
  listPublic,
  countPublic,
  findById,
  findByLinkedinSourceId,
  listAdmin,
  countAdmin,
  create,
  update,
  remove,
  upsertFromLinkedin,
  saveOauthToken,
  findLatestOauthToken
};
