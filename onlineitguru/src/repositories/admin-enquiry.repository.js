const { query } = require('../db/mysql');

function getFilters({ search }) {
  const filters = ['l.deleted_at IS NULL', "l.title = 'Free Trial Enquiry'"];
  const params = [];

  if (search) {
    filters.push(
      '(l.person LIKE ? OR l.email LIKE ? OR l.phone LIKE ? OR l.organization LIKE ? OR l.course LIKE ? OR l.custom_values LIKE ?)'
    );
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  return { filters, params };
}

async function findById(id) {
  const rows = await query(
    `SELECT l.id, l.person, l.email, l.phone, l.title, l.organization, l.website,
            l.course, l.self_paced, l.live_price, l.custom_values, l.created_at, l.updated_at
     FROM leads l
     WHERE l.id = ?
       AND l.deleted_at IS NULL
       AND l.title = 'Free Trial Enquiry'
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function list({ search, limit, offset }) {
  const { filters, params } = getFilters({ search });
  params.push(limit, offset);

  return query(
    `SELECT l.id, l.person, l.email, l.phone, l.title, l.organization, l.website,
            l.course, l.self_paced, l.live_price, l.custom_values, l.created_at, l.updated_at
     FROM leads l
     WHERE ${filters.join(' AND ')}
     ORDER BY l.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search }) {
  const { filters, params } = getFilters({ search });
  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM leads l
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

module.exports = {
  findById,
  list,
  count
};
