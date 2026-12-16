const bcrypt = require('bcryptjs');
const { randomUUID } = require('crypto');

const userRepository = require('../repositories/user.repository');
const AppError = require('../utils/app-error');

async function listUsers(queryParams = {}) {
  return userRepository.findAll(queryParams);
}

async function getUserById(id) {
  const user = await userRepository.findById(id);

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return user;
}

async function createUser(payload, actorId) {
  const existingUser = await userRepository.findByEmail(payload.email);

  if (existingUser) {
    throw new AppError(409, 'Email is already in use');
  }

  const passwordHash = (await bcrypt.hash(payload.password, 12)).replace(/^\$2a\$/, '$2y$');
  const role = await userRepository.findRoleByName(payload.role || 'user');

  if (!role) {
    throw new AppError(400, 'Requested role does not exist');
  }

  const userId = randomUUID();
  await userRepository.create({
    id: userId,
    name: payload.name,
    firstName: payload.firstName || null,
    lastName: payload.lastName || null,
    email: payload.email,
    phone: payload.phone || null,
    status: payload.status || 'active',
    password: passwordHash,
    avatar: payload.avatar || null,
    createdBy: actorId || userId
  });

  await userRepository.assignRole({
    userId,
    roleId: role.id,
    actorId: actorId || userId
  });

  return getUserById(userId);
}

async function findOrCreatePaymentUser(payload) {
  const email = payload.email.toLowerCase();
  const existingUser = await userRepository.findByEmail(email);

  if (existingUser) {
    return existingUser;
  }

  const generatedPassword = randomUUID() + randomUUID();
  return createUser(
    {
      name: payload.name,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email,
      password: generatedPassword,
      phone: payload.phone,
      status: 'active',
      role: 'user'
    },
    null
  );
}

async function updateUser(id, payload, actorId) {
  const existingUser = await userRepository.findById(id);

  if (!existingUser) {
    throw new AppError(404, 'User not found');
  }

  if (payload.email) {
    const emailOwner = await userRepository.findByEmail(payload.email);

    if (emailOwner && emailOwner.id !== id) {
      throw new AppError(409, 'Email is already in use');
    }
  }

  const updateData = {
    name: payload.name,
    email: payload.email,
    firstName: payload.firstName,
    lastName: payload.lastName,
    phone: payload.phone,
    status: payload.status,
    avatar: payload.avatar,
    updatedBy: actorId,
    linkedinUrl: payload.linkedinUrl
  };

  if (payload.password) {
    updateData.password = (await bcrypt.hash(payload.password, 12)).replace(/^\$2a\$/, '$2y$');
  }

  await userRepository.update(id, updateData);

  if (payload.role) {
    const role = await userRepository.findRoleByName(payload.role);

    if (!role) {
      throw new AppError(400, 'Requested role does not exist');
    }

    await userRepository.replaceRoles({
      userId: id,
      roleIds: [role.id],
      actorId
    });
  }

  return getUserById(id);
}

async function deleteUser(id, actorId) {
  const deleted = await userRepository.softDelete(id, actorId);

  if (!deleted) {
    throw new AppError(404, 'User not found');
  }

  return { deleted: true };
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  findOrCreatePaymentUser,
  updateUser,
  deleteUser
};
