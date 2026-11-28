const userService = require('../services/user.service');
const asyncHandler = require('../utils/async-handler');

const listUsers = asyncHandler(async (req, res) => {
  const users = await userService.listUsers();

  res.status(200).json({
    success: true,
    count: users.length,
    data: users
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(req.params.id);

  res.status(200).json({
    success: true,
    data: user
  });
});

const createUser = asyncHandler(async (req, res) => {
  const user = await userService.createUser(req.body, req.user.id);

  res.status(201).json({
    success: true,
    data: user
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await userService.updateUser(req.params.id, req.body, req.user.id);

  res.status(200).json({
    success: true,
    data: user
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const result = await userService.deleteUser(req.params.id, req.user.id);

  res.status(200).json({
    success: true,
    data: result
  });
});

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
