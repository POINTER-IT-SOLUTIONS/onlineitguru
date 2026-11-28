const trainerRepository = require('../repositories/trainer.repository');
const AppError = require('../utils/app-error');

async function listPublicTrainers() {
  return trainerRepository.findActiveTrainers();
}

async function listAdminTrainers(query = {}) {
  const page = Math.max(1, Number(query.page || 1));
  const limit = Math.max(1, Math.min(100, Number(query.limit || 10)));
  const offset = (page - 1) * limit;
  const search = query.search ? String(query.search).trim() : '';

  const [items, total] = await Promise.all([
    trainerRepository.listAdminTrainers({ search, limit, offset }),
    trainerRepository.countAdminTrainers({ search })
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
}

async function getTrainerById(id) {
  const trainer = await trainerRepository.findById(id);
  if (!trainer) {
    throw new AppError(404, 'Trainer not found');
  }
  return trainer;
}

async function createTrainer(payload) {
  if (!payload.name || !payload.name.trim()) {
    throw new AppError(400, 'Trainer name is required');
  }
  if (!payload.designation || !payload.designation.trim()) {
    throw new AppError(400, 'Trainer designation is required');
  }

  return trainerRepository.createTrainer(payload);
}

async function updateTrainer(id, payload) {
  await getTrainerById(id);
  return trainerRepository.updateTrainer(id, payload);
}

async function deleteTrainer(id) {
  await getTrainerById(id);
  return trainerRepository.deleteTrainer(id);
}

module.exports = {
  listPublicTrainers,
  listAdminTrainers,
  getTrainerById,
  createTrainer,
  updateTrainer,
  deleteTrainer
};
