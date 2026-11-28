const { randomUUID } = require('crypto');
const { query } = require('../db/mysql');

const selectColumns = `
  id, name, designation, company, image, expertise, experience, students,
  rating, linkedin_url, position, status, created_at, updated_at
`;

function parseExpertise(expertise) {
  if (!expertise) return [];
  if (Array.isArray(expertise)) return expertise;
  try {
    const parsed = JSON.parse(expertise);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return String(expertise).split(',').map(s => s.trim()).filter(Boolean);
  }
}

function mapTrainer(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    designation: row.designation,
    company: row.company,
    image: row.image,
    expertise: parseExpertise(row.expertise),
    experience: row.experience,
    students: row.students,
    rating: row.rating,
    linkedinUrl: row.linkedin_url,
    position: Number(row.position || 0),
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

async function findActiveTrainers() {
  const rows = await query(
    `SELECT ${selectColumns}
     FROM trainers
     WHERE status = 'active'
       AND deleted_at IS NULL
     ORDER BY created_at DESC, position ASC`
  );
  return rows.map(mapTrainer);
}

async function findById(id) {
  const rows = await query(
    `SELECT ${selectColumns}
     FROM trainers
     WHERE id = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [id]
  );
  return mapTrainer(rows[0]);
}

async function listAdminTrainers({ search, limit = 10, offset = 0 }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(name LIKE ? OR designation LIKE ? OR company LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  const rows = await query(
    `SELECT ${selectColumns}
     FROM trainers
     WHERE ${filters.join(' AND ')}
     ORDER BY created_at DESC, position ASC
     LIMIT ? OFFSET ?`,
    params
  );

  return rows.map(mapTrainer);
}

async function countAdminTrainers({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(name LIKE ? OR designation LIKE ? OR company LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM trainers
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function createTrainer(payload) {
  const id = randomUUID();
  const expertiseJson = Array.isArray(payload.expertise)
    ? JSON.stringify(payload.expertise)
    : (typeof payload.expertise === 'string' && payload.expertise.startsWith('[') ? payload.expertise : JSON.stringify(String(payload.expertise || '').split(',').map(s => s.trim()).filter(Boolean)));

  await query(
    `INSERT INTO trainers (
       id, name, designation, company, image, expertise, experience, students,
       rating, linkedin_url, position, status, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      payload.name,
      payload.designation,
      payload.company || null,
      payload.image || null,
      expertiseJson,
      payload.experience || null,
      payload.students || null,
      payload.rating || '5.0',
      payload.linkedinUrl || null,
      Number(payload.position || 0),
      payload.status || 'active'
    ]
  );

  return findById(id);
}

async function updateTrainer(id, payload) {
  const fields = [];
  const values = [];

  if (payload.name !== undefined) {
    fields.push('name = ?');
    values.push(payload.name);
  }
  if (payload.designation !== undefined) {
    fields.push('designation = ?');
    values.push(payload.designation);
  }
  if (payload.company !== undefined) {
    fields.push('company = ?');
    values.push(payload.company || null);
  }
  if (payload.image !== undefined) {
    fields.push('image = ?');
    values.push(payload.image || null);
  }
  if (payload.expertise !== undefined) {
    const expertiseJson = Array.isArray(payload.expertise)
      ? JSON.stringify(payload.expertise)
      : (typeof payload.expertise === 'string' && payload.expertise.startsWith('[') ? payload.expertise : JSON.stringify(String(payload.expertise || '').split(',').map(s => s.trim()).filter(Boolean)));
    fields.push('expertise = ?');
    values.push(expertiseJson);
  }
  if (payload.experience !== undefined) {
    fields.push('experience = ?');
    values.push(payload.experience || null);
  }
  if (payload.students !== undefined) {
    fields.push('students = ?');
    values.push(payload.students || null);
  }
  if (payload.rating !== undefined) {
    fields.push('rating = ?');
    values.push(payload.rating || '5.0');
  }
  if (payload.linkedinUrl !== undefined) {
    fields.push('linkedin_url = ?');
    values.push(payload.linkedinUrl || null);
  }
  if (payload.position !== undefined) {
    fields.push('position = ?');
    values.push(Number(payload.position || 0));
  }
  if (payload.status !== undefined) {
    fields.push('status = ?');
    values.push(payload.status || 'active');
  }

  if (fields.length > 0) {
    values.push(id);
    await query(
      `UPDATE trainers
       SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = ?
         AND deleted_at IS NULL`,
      values
    );
  }

  return findById(id);
}

async function deleteTrainer(id) {
  const result = await query(
    `UPDATE trainers
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  findActiveTrainers,
  findById,
  listAdminTrainers,
  countAdminTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer
};
