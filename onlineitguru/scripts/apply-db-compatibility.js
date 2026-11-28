const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

function required(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required`);
  }

  return value;
}

function getDbConfig() {
  return {
    host: required('MYSQL_HOST'),
    port: Number(process.env.MYSQL_PORT || 3306),
    user: required('MYSQL_USER'),
    password: process.env.MYSQL_PASSWORD || '',
    database: required('MYSQL_DATABASE'),
    multipleStatements: true
  };
}

function quoteId(value) {
  return `\`${String(value).replace(/`/g, '``')}\``;
}

async function tableExists(connection, tableName) {
  const [rows] = await connection.execute(
    `SELECT 1
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
     LIMIT 1`,
    [tableName]
  );

  return rows.length > 0;
}

async function columnExists(connection, tableName, columnName) {
  const [rows] = await connection.execute(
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

async function indexExists(connection, tableName, indexName) {
  const [rows] = await connection.execute(
    `SELECT 1
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = ?
       AND INDEX_NAME = ?
     LIMIT 1`,
    [tableName, indexName]
  );

  return rows.length > 0;
}

async function run(connection, label, sql) {
  await connection.query(sql);
  console.log(`OK ${label}`);
}

async function addColumnIfMissing(connection, tableName, columnName, definition) {
  if (!(await tableExists(connection, tableName))) {
    console.log(`SKIP ${tableName}.${columnName}: table missing`);
    return;
  }

  if (await columnExists(connection, tableName, columnName)) {
    console.log(`OK ${tableName}.${columnName}: exists`);
    return;
  }

  await run(connection, `add ${tableName}.${columnName}`, `ALTER TABLE ${quoteId(tableName)} ADD COLUMN ${quoteId(columnName)} ${definition}`);
}

async function addIndexIfMissing(connection, tableName, indexName, definition) {
  if (!(await tableExists(connection, tableName))) {
    console.log(`SKIP ${tableName}.${indexName}: table missing`);
    return;
  }

  if (await indexExists(connection, tableName, indexName)) {
    console.log(`OK ${tableName}.${indexName}: exists`);
    return;
  }

  await run(connection, `add ${tableName}.${indexName}`, `ALTER TABLE ${quoteId(tableName)} ADD ${definition}`);
}

async function modifyColumnIfExists(connection, tableName, columnName, definition) {
  if (!(await columnExists(connection, tableName, columnName))) {
    console.log(`SKIP ${tableName}.${columnName}: column missing`);
    return;
  }

  await run(connection, `modify ${tableName}.${columnName}`, `ALTER TABLE ${quoteId(tableName)} MODIFY COLUMN ${quoteId(columnName)} ${definition}`);
}

async function createCompatibilityTables(connection) {
  await run(
    connection,
    'create pending_payments',
    `CREATE TABLE IF NOT EXISTS pending_payments (
      id CHAR(36) NOT NULL,
      course_id CHAR(36) NULL,
      user_id CHAR(36) NULL,
      email VARCHAR(255) NULL,
      phone VARCHAR(255) NULL,
      status VARCHAR(255) NULL,
      transaction_id VARCHAR(255) NULL,
      payment_data LONGTEXT NULL,
      payment_response LONGTEXT NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      deleted_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY pending_payments_course_id_index (course_id),
      KEY pending_payments_user_id_index (user_id),
      KEY pending_payments_status_index (status)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create payments',
    `CREATE TABLE IF NOT EXISTS payments (
      id CHAR(36) NOT NULL,
      user_id CHAR(36) NULL,
      course_id CHAR(36) NOT NULL,
      customer_name VARCHAR(255) NOT NULL,
      customer_email VARCHAR(255) NOT NULL,
      customer_phone VARCHAR(32) NULL,
      merchant_txn_no VARCHAR(20) NOT NULL,
      gateway VARCHAR(50) NOT NULL DEFAULT 'icici',
      amount DECIMAL(10,2) NOT NULL,
      currency_code VARCHAR(3) NOT NULL DEFAULT '356',
      status VARCHAR(32) NOT NULL DEFAULT 'initiated',
      gateway_txn_id VARCHAR(64) NULL,
      gateway_payment_id VARCHAR(64) NULL,
      payment_mode VARCHAR(64) NULL,
      payment_instrument VARCHAR(255) NULL,
      payment_request LONGTEXT NULL,
      initiate_response LONGTEXT NULL,
      callback_response LONGTEXT NULL,
      status_response LONGTEXT NULL,
      secure_hash_verified TINYINT(1) NOT NULL DEFAULT 0,
      failure_reason VARCHAR(500) NULL,
      paid_at DATETIME NULL,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      deleted_at DATETIME NULL,
      PRIMARY KEY (id),
      UNIQUE KEY payments_merchant_txn_no_unique (merchant_txn_no),
      KEY payments_user_id_index (user_id),
      KEY payments_customer_email_index (customer_email),
      KEY payments_course_id_index (course_id),
      KEY payments_status_index (status)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create course_enrollments',
    `CREATE TABLE IF NOT EXISTS course_enrollments (
      id CHAR(36) NOT NULL,
      user_id CHAR(36) NOT NULL,
      course_id CHAR(36) NOT NULL,
      payment_id CHAR(36) NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      enrolled_at DATETIME NOT NULL,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      deleted_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY course_enrollments_user_id_index (user_id),
      KEY course_enrollments_course_id_index (course_id),
      KEY course_enrollments_payment_id_index (payment_id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create linkedin_reviews',
    `CREATE TABLE IF NOT EXISTS linkedin_reviews (
      id CHAR(36) NOT NULL,
      reviewer_name VARCHAR(255) NOT NULL,
      reviewer_headline VARCHAR(255) NULL,
      reviewer_profile_url VARCHAR(500) NULL,
      reviewer_avatar_url VARCHAR(500) NULL,
      review_text TEXT NOT NULL,
      rating TINYINT NULL,
      review_url VARCHAR(500) NULL,
      posted_at DATETIME NULL,
      source VARCHAR(50) NOT NULL DEFAULT 'linkedin',
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      position INT NOT NULL DEFAULT 0,
      linkedin_source_id VARCHAR(255) NULL,
      raw_data LONGTEXT NULL,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      deleted_at DATETIME NULL,
      PRIMARY KEY (id),
      UNIQUE KEY linkedin_reviews_source_unique (linkedin_source_id),
      KEY linkedin_reviews_status_index (status),
      KEY linkedin_reviews_featured_index (is_featured),
      KEY linkedin_reviews_position_index (position)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create linkedin_oauth_tokens',
    `CREATE TABLE IF NOT EXISTS linkedin_oauth_tokens (
      id CHAR(36) NOT NULL,
      provider VARCHAR(50) NOT NULL DEFAULT 'linkedin',
      access_token LONGTEXT NOT NULL,
      refresh_token LONGTEXT NULL,
      scope VARCHAR(1000) NULL,
      expires_at DATETIME NULL,
      refresh_expires_at DATETIME NULL,
      created_at DATETIME NOT NULL,
      updated_at DATETIME NOT NULL,
      PRIMARY KEY (id),
      KEY linkedin_oauth_tokens_provider_index (provider)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_pages',
    `CREATE TABLE IF NOT EXISTS seo_pages (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      path VARCHAR(2048) NOT NULL,
      object VARCHAR(255) NULL,
      object_id VARCHAR(255) NULL,
      robot_index VARCHAR(32) NULL DEFAULT 'index',
      robot_follow VARCHAR(32) NULL DEFAULT 'follow',
      canonical_url VARCHAR(2048) NULL,
      title VARCHAR(500) NULL,
      title_source VARCHAR(255) NULL,
      description TEXT NULL,
      description_source VARCHAR(255) NULL,
      change_frequency VARCHAR(50) NULL DEFAULT 'monthly',
      priority DECIMAL(3,2) NULL DEFAULT 0.50,
      \`schema\` LONGTEXT NULL,
      focus_keyword VARCHAR(255) NULL,
      tags LONGTEXT NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY seo_pages_path_index (path(255)),
      KEY seo_pages_object_index (object, object_id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_meta_tags',
    `CREATE TABLE IF NOT EXISTS seo_meta_tags (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(255) NULL,
      property VARCHAR(255) NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      \`group\` VARCHAR(255) NULL,
      input_type VARCHAR(100) NULL DEFAULT 'text',
      default_value TEXT NULL,
      input_placeholder VARCHAR(500) NULL,
      input_label VARCHAR(500) NULL,
      input_info TEXT NULL,
      visibility VARCHAR(100) NULL DEFAULT 'page',
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_page_meta_tags',
    `CREATE TABLE IF NOT EXISTS seo_page_meta_tags (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      seo_page_id BIGINT UNSIGNED NOT NULL,
      seo_meta_tag_id BIGINT UNSIGNED NOT NULL,
      content TEXT NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY seo_page_meta_tags_page_index (seo_page_id),
      KEY seo_page_meta_tags_meta_index (seo_meta_tag_id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_link_tags',
    `CREATE TABLE IF NOT EXISTS seo_link_tags (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      rel VARCHAR(255) NULL,
      href VARCHAR(2048) NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      page_id BIGINT UNSIGNED NOT NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY seo_link_tags_page_index (page_id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_page_images',
    `CREATE TABLE IF NOT EXISTS seo_page_images (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      page_id BIGINT UNSIGNED NOT NULL,
      src VARCHAR(2048) NULL,
      title VARCHAR(500) NULL,
      caption TEXT NULL,
      location VARCHAR(255) NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id),
      KEY seo_page_images_page_index (page_id)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create seo_settings',
    `CREATE TABLE IF NOT EXISTS seo_settings (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      label VARCHAR(255) NULL,
      \`key\` VARCHAR(255) NOT NULL,
      value TEXT NULL,
      description TEXT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'active',
      \`group\` VARCHAR(255) NULL,
      created_at DATETIME NULL,
      updated_at DATETIME NULL,
      PRIMARY KEY (id),
      UNIQUE KEY seo_settings_key_unique (\`key\`)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );

  await run(
    connection,
    'create password_resets',
    `CREATE TABLE IF NOT EXISTS password_resets (
      id CHAR(36) NOT NULL,
      email VARCHAR(255) NOT NULL,
      otp VARCHAR(10) NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME NOT NULL,
      PRIMARY KEY (id),
      KEY password_resets_email_index (email),
      KEY password_resets_otp_index (otp)
    ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  );
}

async function alterExistingTables(connection) {
  await addColumnIfMissing(connection, 'users', 'social_id', 'VARCHAR(60) NULL');
  await addColumnIfMissing(connection, 'users', 'social_type', 'VARCHAR(60) NULL');
  await addColumnIfMissing(connection, 'users', 'linkedin_url', 'VARCHAR(500) NULL');
  await addColumnIfMissing(connection, 'users', 'avatar', 'VARCHAR(255) NULL');
  await addColumnIfMissing(connection, 'users', 'email_verified_at', 'VARCHAR(255) NULL');

  await addColumnIfMissing(connection, 'password_resets', 'id', 'CHAR(36) NULL');
  await addColumnIfMissing(connection, 'password_resets', 'otp', 'VARCHAR(10) NULL');
  await addColumnIfMissing(connection, 'password_resets', 'token', 'VARCHAR(255) NULL');
  await addColumnIfMissing(connection, 'password_resets', 'expires_at', 'DATETIME NULL');

  await addIndexIfMissing(connection, 'users', 'users_social_index', 'KEY users_social_index (social_type, social_id)');

  await modifyColumnIfExists(connection, 'course_offers', 'course_id', 'VARCHAR(255) NULL');
  await modifyColumnIfExists(connection, 'course_offers', 'live_price', 'VARCHAR(255) NULL');
  await modifyColumnIfExists(connection, 'course_offers', 'price', 'VARCHAR(255) NULL');

  await addColumnIfMissing(connection, 'leads', 'course', 'VARCHAR(255) NULL');
  await addColumnIfMissing(connection, 'leads', 'self_paced', 'TINYINT(1) NULL');
  await addColumnIfMissing(connection, 'leads', 'live_price', 'DECIMAL(12,2) NULL');
  await modifyColumnIfExists(connection, 'leads', 'course', 'VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NULL');

  await addColumnIfMissing(connection, 'course_reviews', 'status', "VARCHAR(255) NULL DEFAULT 'approved'");
  await addColumnIfMissing(connection, 'course_reviews', 'user_name', 'VARCHAR(255) NULL');
  await addColumnIfMissing(connection, 'course_reviews', 'rating', 'DECIMAL(3,2) NULL');
  await addColumnIfMissing(connection, 'course_reviews', 'review', 'TEXT NULL');

  await modifyColumnIfExists(connection, 'courses', 'rating', 'DECIMAL(3,2) NULL DEFAULT 5.00');
  await modifyColumnIfExists(connection, 'course_reviews', 'rating', 'DECIMAL(3,2) NULL DEFAULT 5.00');
  await modifyColumnIfExists(connection, 'linkedin_reviews', 'rating', 'DECIMAL(3,2) NULL DEFAULT 5.00');

  await addColumnIfMissing(connection, 'posts', 'feature_image', 'VARCHAR(255) NULL');
  await addColumnIfMissing(connection, 'posts', 'keywords', 'TEXT NULL');
  await addColumnIfMissing(connection, 'posts', 'posted_at', 'DATETIME NULL');
  await addColumnIfMissing(connection, 'categories', 'subtitle', 'TEXT NULL');
}

async function seedSeoDefaults(connection) {
  const defaults = [
    ['Site Title', 'site_title', 'OnlineITGuru', 'Default site title', 'active', 'global'],
    ['Robots Index', 'robot_index', 'index', 'Default robots index directive', 'active', 'global'],
    ['Robots Follow', 'robot_follow', 'follow', 'Default robots follow directive', 'active', 'global']
  ];

  for (const row of defaults) {
    await connection.execute(
      `INSERT IGNORE INTO seo_settings (label, \`key\`, value, description, status, \`group\`, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      row
    );
  }

  const metaTags = [
    ['description', null, 'active', 'basic', 'textarea', null, 'Page description', 'Description', null, 'page'],
    ['keywords', null, 'active', 'basic', 'text', null, 'keyword one, keyword two', 'Keywords', null, 'page'],
    [null, 'og:title', 'active', 'open_graph', 'text', null, 'Open Graph title', 'OG Title', null, 'page'],
    [null, 'og:description', 'active', 'open_graph', 'textarea', null, 'Open Graph description', 'OG Description', null, 'page']
  ];

  for (const row of metaTags) {
    await connection.execute(
      `INSERT INTO seo_meta_tags (
         name, property, status, \`group\`, input_type, default_value,
         input_placeholder, input_label, input_info, visibility, created_at, updated_at
       )
       SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW()
       WHERE NOT EXISTS (
         SELECT 1 FROM seo_meta_tags
         WHERE (name <=> ?) AND (property <=> ?)
       )`,
      [...row, row[0], row[1]]
    );
  }
}

async function validate(connection) {
  const requiredTables = [
    'payments',
    'course_enrollments',
    'linkedin_reviews',
    'linkedin_oauth_tokens',
    'pending_payments',
    'seo_pages',
    'seo_meta_tags',
    'seo_page_meta_tags',
    'seo_link_tags',
    'seo_page_images',
    'seo_settings',
    'password_resets'
  ];
  const missingTables = [];

  for (const table of requiredTables) {
    if (!(await tableExists(connection, table))) {
      missingTables.push(table);
    }
  }

  const requiredColumns = [
    ['users', 'social_id'],
    ['users', 'social_type'],
    ['users', 'linkedin_url'],
    ['payments', 'merchant_txn_no'],
    ['course_enrollments', 'payment_id'],
    ['linkedin_reviews', 'linkedin_source_id']
  ];
  const missingColumns = [];

  for (const [table, column] of requiredColumns) {
    if (!(await columnExists(connection, table, column))) {
      missingColumns.push(`${table}.${column}`);
    }
  }

  console.log(
    JSON.stringify(
      {
        missingTables,
        missingColumns,
        ok: missingTables.length === 0 && missingColumns.length === 0
      },
      null,
      2
    )
  );

  if (missingTables.length || missingColumns.length) {
    process.exitCode = 1;
  }
}

async function main() {
  const connection = await mysql.createConnection(getDbConfig());

  try {
    await createCompatibilityTables(connection);
    await alterExistingTables(connection);
    await seedSeoDefaults(connection);
    await validate(connection);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error(error.stack || error.message);
  process.exit(1);
});
