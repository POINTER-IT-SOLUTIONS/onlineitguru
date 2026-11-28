const trainerService = require('../services/trainer.service');
const asyncHandler = require('../utils/async-handler');

const listPublicTrainers = asyncHandler(async (req, res) => {
  const data = await trainerService.listPublicTrainers();
  res.status(200).json({ success: true, data });
});

const listAdminTrainers = asyncHandler(async (req, res) => {
  const data = await trainerService.listAdminTrainers(req.query);
  res.status(200).json({ success: true, data });
});

const getTrainerById = asyncHandler(async (req, res) => {
  const data = await trainerService.getTrainerById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createTrainer = asyncHandler(async (req, res) => {
  const data = await trainerService.createTrainer(req.body);
  res.status(201).json({ success: true, data });
});

const updateTrainer = asyncHandler(async (req, res) => {
  const data = await trainerService.updateTrainer(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteTrainer = asyncHandler(async (req, res) => {
  const data = await trainerService.deleteTrainer(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listPublicTrainers,
  listAdminTrainers,
  getTrainerById,
  createTrainer,
  updateTrainer,
  deleteTrainer
};
