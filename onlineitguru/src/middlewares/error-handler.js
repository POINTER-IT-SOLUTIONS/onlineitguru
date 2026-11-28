function errorHandler(error, req, res, next) {
  req.log.error({ err: error }, 'Request failed');

  const statusCode = error.statusCode || error.status || 500;
  const isProduction = process.env.NODE_ENV === 'production';

  res.status(statusCode).json({
    success: false,
    message: error.message || 'Internal Server Error',
    ...(error.details ? { details: error.details } : {}),
    ...(isProduction ? {} : { stack: error.stack })
  });
}

module.exports = errorHandler;
