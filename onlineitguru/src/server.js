const http = require('http');

const app = require('./app');
const { env } = require('./config/env');
const { logger } = require('./config/logger');
const { checkDatabaseConnection, closeDatabasePool } = require('./db/mysql');

const server = http.createServer(app);

async function startServer() {
  try {
    await checkDatabaseConnection();

    server.listen(env.PORT, () => {
      logger.info(
        {
          port: env.PORT,
          environment: env.NODE_ENV
        },
        'Server started successfully'
      );
    });
  } catch (error) {
    logger.fatal({ err: error }, 'Failed to start server');
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info({ signal }, 'Shutdown signal received');

  server.close(async (serverError) => {
    if (serverError) {
      logger.error({ err: serverError }, 'Error while closing HTTP server');
      process.exit(1);
    }

    try {
      await closeDatabasePool();
      logger.info('HTTP server and database pool closed');
      process.exit(0);
    } catch (dbError) {
      logger.error({ err: dbError }, 'Error while closing database pool');
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
