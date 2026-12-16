const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

const { env } = require('../config/env');
const { logger } = require('../config/logger');

const AWS = require('aws-sdk');
AWS.config.update({ region: 'ap-south-1' });

const pool = mysql.createPool({
  host: env.MYSQL_HOST,
  port: env.MYSQL_PORT,
  user: env.MYSQL_USER,
  password: env.MYSQL_PASSWORD,
  database: env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: env.MYSQL_CONNECTION_LIMIT,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  idleTimeout: 60000,
  connectTimeout: 20000,
  ssl: {
    rejectUnauthorized: false,
    ca: fs.readFileSync('./global-bundle.pem')
  }
});

async function checkDatabaseConnection() {
  const connection = await pool.getConnection();

  try {
    await connection.ping();
    logger.info('MySQL connection verified');

    try {
      await connection.query(`
        ALTER TABLE course_offers 
        MODIFY COLUMN course_id VARCHAR(255) NULL
      `);
      logger.info('MySQL schema update: course_offers.course_id column is now nullable');
    } catch (err) {
      logger.warn({ err }, 'MySQL schema update for course_id skipped or failed');
    }

    try {
      await connection.query(`
        ALTER TABLE course_offers 
        MODIFY COLUMN live_price VARCHAR(255) NULL
      `);
      logger.info('MySQL schema update: course_offers.live_price column is now nullable');
    } catch (err) {
      logger.warn({ err }, 'MySQL schema update for live_price skipped or failed');
    }

    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS password_resets (
          id CHAR(36) NULL,
          email VARCHAR(255) NOT NULL,
          otp VARCHAR(10) NULL,
          token VARCHAR(255) NULL,
          expires_at DATETIME NULL,
          created_at DATETIME NULL,
          KEY password_resets_email_index (email),
          KEY password_resets_otp_index (otp)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      const [cols] = await connection.query(`SHOW COLUMNS FROM password_resets`);
      const colNames = cols.map((c) => c.Field);

      if (!colNames.includes('id')) {
        await connection.query(`ALTER TABLE password_resets ADD COLUMN id CHAR(36) NULL`);
      }
      if (!colNames.includes('otp')) {
        await connection.query(`ALTER TABLE password_resets ADD COLUMN otp VARCHAR(10) NULL`);
      }
      if (!colNames.includes('token')) {
        await connection.query(`ALTER TABLE password_resets ADD COLUMN token VARCHAR(255) NULL`);
      }
      if (!colNames.includes('expires_at')) {
        await connection.query(`ALTER TABLE password_resets ADD COLUMN expires_at DATETIME NULL`);
      }

      logger.info('MySQL schema update: password_resets table ensured with compatibility columns');
    } catch (err) {
      logger.warn({ err }, 'MySQL schema update for password_resets skipped or failed');
    }

    try {
      const [roleRows] = await connection.query("SELECT id, deleted_at, is_deleted FROM roles WHERE name = 'content_creator' LIMIT 1");
      if (roleRows.length === 0) {
        const { randomUUID } = require('crypto');
        const roleId = randomUUID();
        await connection.query("INSERT INTO roles (id, name, display_name, created_by, created_at, updated_at) VALUES (?, 'content_creator', 'Content Creator', 'system', NOW(), NOW())", [roleId]);
        logger.info('MySQL database update: content_creator role has been created');
      } else if (roleRows[0].deleted_at !== null || roleRows[0].is_deleted === 1) {
        await connection.query("UPDATE roles SET deleted_at = NULL, is_deleted = NULL, updated_at = NOW() WHERE name = 'content_creator'");
        logger.info('MySQL database update: content_creator role has been restored (undeleted)');
      }
    } catch (err) {
      logger.warn({ err }, 'MySQL database update for content_creator role skipped or failed');
    }

    try {
      await connection.query(`
        CREATE TABLE IF NOT EXISTS trainers (
          id CHAR(36) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          designation VARCHAR(255) NOT NULL,
          company VARCHAR(255) NULL,
          image VARCHAR(500) NULL,
          expertise JSON NULL,
          experience VARCHAR(50) NULL,
          students VARCHAR(50) NULL,
          rating VARCHAR(50) DEFAULT '5.0',
          linkedin_url VARCHAR(500) NULL,
          position INT DEFAULT 0,
          status ENUM('active', 'inactive') DEFAULT 'active',
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          deleted_at DATETIME NULL,
          INDEX idx_trainers_status (status, deleted_at),
          INDEX idx_trainers_position (position)
        ) DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
      `);

      const [trainerRows] = await connection.query("SELECT COUNT(*) AS total FROM trainers WHERE deleted_at IS NULL");
      if (Number(trainerRows[0]?.total || 0) === 0) {
        const { randomUUID } = require('crypto');
        const defaultTrainers = [
          {
            name: "Dr. Ananya Iyer",
            designation: "Lead Data Scientist",
            company: "Ex-Google, Meta",
            image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=500&h=500&fit=crop",
            expertise: JSON.stringify(["Python", "Machine Learning", "TensorFlow"]),
            experience: "12+",
            students: "5K+",
            rating: "4.9",
            linkedin_url: "https://www.linkedin.com/",
            position: 1
          },
          {
            name: "Rahul Sharma",
            designation: "Senior Full-Stack Dev",
            company: "Ex-Microsoft",
            image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=500&h=500&fit=crop",
            expertise: JSON.stringify(["Next.js", "Node.js", "AWS"]),
            experience: "8+",
            students: "3K+",
            rating: "4.8",
            linkedin_url: "https://www.linkedin.com/",
            position: 2
          },
          {
            name: "Vikram Malhotra",
            designation: "Product Design Manager",
            company: "Ex-Apple",
            image: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=500&h=500&fit=crop",
            expertise: JSON.stringify(["UI/UX", "Figma", "Product Strategy"]),
            experience: "10+",
            students: "4K+",
            rating: "4.9",
            linkedin_url: "https://www.linkedin.com/",
            position: 3
          },
          {
            name: "Sarah Jenkins",
            designation: "Cloud Architecture",
            company: "Ex-AWS Expert",
            image: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=500&h=500&fit=crop",
            expertise: JSON.stringify(["Cloud Native", "Kubernetes", "DevOps"]),
            experience: "15+",
            students: "10K+",
            rating: "5.0",
            linkedin_url: "https://www.linkedin.com/",
            position: 4
          }
        ];

        for (const t of defaultTrainers) {
          await connection.query(
            `INSERT INTO trainers (id, name, designation, company, image, expertise, experience, students, rating, linkedin_url, position, status, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())`,
            [randomUUID(), t.name, t.designation, t.company, t.image, t.expertise, t.experience, t.students, t.rating, t.linkedin_url, t.position]
          );
        }
        logger.info('MySQL database update: default trainers seeded');
      }
    } catch (err) {
      logger.warn({ err }, 'MySQL schema update for trainers table skipped or failed');
    }
  } catch (err) {
    logger.error({ err }, 'MySQL connection verification failed');
    throw err;
  } finally {
    connection.release();
  }
}

const RETRYABLE_DB_ERRORS = new Set([
  'ECONNRESET',
  'ECONNREFUSED',
  'PROTOCOL_CONNECTION_LOST',
  'ETIMEDOUT',
  'EPIPE',
  'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR',
  'PROTOCOL_ENQUEUE_AFTER_QUIT',
  'ER_SERVER_SHUTDOWN'
]);

async function query(sql, params = []) {
  const maxAttempts = 3;
  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const [rows] = await pool.query(sql, params);
      return rows;
    } catch (err) {
      lastError = err;
      const isTransient =
        err && (RETRYABLE_DB_ERRORS.has(err.code) || err.fatal === true);
      if (isTransient && attempt < maxAttempts) {
        logger.warn(
          { code: err.code, fatal: err.fatal, attempt },
          'Transient MySQL connection error; retrying query'
        );
        await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

async function closeDatabasePool() {
  await pool.end();
}

module.exports = {
  pool,
  query,
  checkDatabaseConnection,
  closeDatabasePool
};