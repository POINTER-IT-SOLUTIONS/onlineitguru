const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const DRY_RUN = process.env.MIGRATION_DRY_RUN !== 'false';
const UPDATE_EXISTING = process.env.MIGRATION_UPDATE_EXISTING === 'true';
const TABLES = ['categories', 'courses', 'posts'];

function required(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

function getDbConfig(prefix) {
  return {
    host: required(`${prefix}_MYSQL_HOST`),
    port: Number(process.env[`${prefix}_MYSQL_PORT`] || 3306),
    user: required(`${prefix}_MYSQL_USER`),
    password: process.env[`${prefix}_MYSQL_PASSWORD`] || '',
    database: required(`${prefix}_MYSQL_DATABASE`),
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
  };
}

function getCurrentDbConfig() {
  return {
    host: required('MYSQL_HOST'),
    port: Number(process.env.MYSQL_PORT || 3306),
    user: required('MYSQL_USER'),
    password: process.env.MYSQL_PASSWORD || '',
    database: required('MYSQL_DATABASE'),
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
  };
}

function quoteId(value) {
  return `\`${String(value).replace(/`/g, '``')}\``;
}

async function getColumns(connection, table) {
  const [rows] = await connection.query(`SHOW COLUMNS FROM ${quoteId(table)}`);
  return rows.map((row) => row.Field);
}

async function getRows(connection, table, columns) {
  const select = columns.map(quoteId).join(', ');
  const [rows] = await connection.query(`SELECT ${select} FROM ${quoteId(table)}`);
  return rows;
}

async function findExisting(connection, table, row) {
  if (row.id) {
    const [byId] = await connection.execute(`SELECT id FROM ${quoteId(table)} WHERE id = ? LIMIT 1`, [row.id]);

    if (byId.length) {
      return byId[0].id;
    }
  }

  if (row.slug) {
    const [bySlug] = await connection.execute(
      `SELECT id FROM ${quoteId(table)} WHERE slug = ? AND deleted_at IS NULL LIMIT 1`,
      [row.slug]
    );

    if (bySlug.length) {
      return bySlug[0].id;
    }
  }

  return null;
}

function normalizeRow(table, row) {
  const normalized = { ...row };

  if (['courses', 'posts'].includes(table) && 'status' in normalized) {
    normalized.status = 'active';
  }

  if ('deleted_at' in normalized) {
    normalized.deleted_at = null;
  }

  return normalized;
}

async function insertRow(connection, table, row, columns) {
  const insertColumns = columns.filter((column) => row[column] !== undefined);
  const placeholders = insertColumns.map(() => '?').join(', ');
  const values = insertColumns.map((column) => row[column]);

  await connection.execute(
    `INSERT INTO ${quoteId(table)} (${insertColumns.map(quoteId).join(', ')}) VALUES (${placeholders})`,
    values
  );
}

async function updateRow(connection, table, id, row, columns) {
  const updateColumns = columns.filter((column) => column !== 'id' && row[column] !== undefined);

  if (!updateColumns.length) {
    return;
  }

  const assignments = updateColumns.map((column) => `${quoteId(column)} = ?`).join(', ');
  const values = updateColumns.map((column) => row[column]);
  values.push(id);

  await connection.execute(`UPDATE ${quoteId(table)} SET ${assignments} WHERE id = ?`, values);
}

async function activateExistingRow(connection, table, id, columns) {
  const fields = [];
  const values = [];

  if (columns.includes('status') && ['courses', 'posts'].includes(table)) {
    fields.push('status = ?');
    values.push('active');
  }

  if (columns.includes('deleted_at')) {
    fields.push('deleted_at = ?');
    values.push(null);
  }

  if (columns.includes('updated_at')) {
    fields.push('updated_at = COALESCE(updated_at, NOW())');
  }

  if (!fields.length) {
    return false;
  }

  values.push(id);
  await connection.execute(`UPDATE ${quoteId(table)} SET ${fields.join(', ')} WHERE id = ?`, values);
  return true;
}

async function migrateTable({ oldDb, newDb, table }) {
  const oldColumns = await getColumns(oldDb, table);
  const newColumns = await getColumns(newDb, table);
  const sharedColumns = oldColumns.filter((column) => newColumns.includes(column));

  if (!sharedColumns.includes('id')) {
    throw new Error(`${table}: shared id column is required`);
  }

  const rows = await getRows(oldDb, table, sharedColumns);
  const stats = {
    table,
    scanned: rows.length,
    inserted: 0,
    updated: 0,
    skipped: 0
  };

  for (const oldRow of rows) {
    const row = normalizeRow(table, oldRow);
    const existingId = await findExisting(newDb, table, row);

    if (DRY_RUN) {
      if (existingId) {
        if (UPDATE_EXISTING) {
          stats.updated += 1;
        } else {
          stats.skipped += 1;
        }
      } else {
        stats.inserted += 1;
      }
      continue;
    }

    if (existingId) {
      if (UPDATE_EXISTING) {
        await updateRow(newDb, table, existingId, row, sharedColumns);
        stats.updated += 1;
      } else if (await activateExistingRow(newDb, table, existingId, sharedColumns)) {
        stats.updated += 1;
      } else {
        stats.skipped += 1;
      }
    } else {
      await insertRow(newDb, table, row, sharedColumns);
      stats.inserted += 1;
    }
  }

  return stats;
}

async function main() {
  const oldDb = await mysql.createPool(getDbConfig('OLD'));
  const newDb = await mysql.createPool(getCurrentDbConfig());
  const allStats = [];

  try {
    for (const table of TABLES) {
      const stats = await migrateTable({ oldDb, newDb, table });
      allStats.push(stats);
    }
  } finally {
    await oldDb.end();
    await newDb.end();
  }

  console.log(
    JSON.stringify(
      {
        dryRun: DRY_RUN,
        tables: allStats
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
