const { query, pool } = require('../src/db/mysql');

async function main() {
  await query('ALTER TABLE upcoming_batches CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
  await query(
    'ALTER TABLE upcoming_batches MODIFY COLUMN id VARCHAR(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL'
  );
  await query(
    'ALTER TABLE upcoming_batches MODIFY COLUMN course_id VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL'
  );

  const rows = await query(
    `SELECT COLUMN_NAME, COLLATION_NAME
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND COLUMN_NAME IN (?, ?, ?)
     ORDER BY COLUMN_NAME`,
    ['upcoming_batches', 'id', 'course_id', 'name']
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
