const AppError = require('../utils/app-error');

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'Authentication is required'));
    }

    const userRoles = req.user.roles || [];

    if (!userRoles.some((role) => allowedRoles.includes(role))) {
      return next(new AppError(403, 'You do not have permission to access this resource'));
    }

    next();
  };
}

module.exports = authorize;
