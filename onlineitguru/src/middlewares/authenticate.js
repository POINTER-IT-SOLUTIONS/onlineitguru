const jwt = require('jsonwebtoken');

const { env } = require('../config/env');
const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/app-error');
const asyncHandler = require('../utils/async-handler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new AppError(401, 'Authorization token is required');
  }

  const token = authorization.split(' ')[1];

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await userRepository.findById(payload.sub);

    if (!user) {
      throw new AppError(401, 'User linked to token no longer exists');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    throw new AppError(401, 'Invalid or expired token');
  }
});

module.exports = authenticate;
