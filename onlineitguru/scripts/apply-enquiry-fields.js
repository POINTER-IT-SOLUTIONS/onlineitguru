const fs = require('fs');
const path = require('path');

const { query, pool } = require('../src/db/mysql');

async function columnExists(tableName, columnName) {
  const rows = await query(
    `SELECT 1
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME = ?
     LIMIT 1`,
    [tableName, columnName]
  );

  return rows.length > 0;
}

async function addColumnIfMissing(tableName, columnName, definition) {
  if (await columnExists(tableName, columnName)) {
    return;
  }

  await query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function main() {
  fs.readFileSync(path.join(__dirname, '..', 'database', 'enquiry_fields.sql'), 'utf8');

  await addColumnIfMissing('leads', 'course', 'VARCHAR(255) NULL AFTER website');
  await addColumnIfMissing('leads', 'self_paced', 'TINYINT(1) NULL AFTER course');
  await addColumnIfMissing('leads', 'live_price', 'DECIMAL(12,2) NULL AFTER self_paced');
  await query(
    'ALTER TABLE leads MODIFY COLUMN course VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL'
  );

  const rows = await query(
    `SELECT COLUMN_NAME, COLUMN_TYPE
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME IN (?, ?, ?)
     ORDER BY COLUMN_NAME`,
    ['leads', 'course', 'self_paced', 'live_price']
  );

  console.log(JSON.stringify(rows, null, 2));
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
