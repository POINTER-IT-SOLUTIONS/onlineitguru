const AppError = require('../utils/app-error');

function validateRequest(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }));

      return next(new AppError(400, 'Validation failed', issues));
    }

    req[source] = result.data;
    next();
  };
}

module.exports = validateRequest;
