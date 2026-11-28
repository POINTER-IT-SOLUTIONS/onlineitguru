const upcomingBatchService = require('../services/upcoming-batch.service');
const asyncHandler = require('../utils/async-handler');

const listPublicBatches = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.listPublicBatches(req.query);
  res.status(200).json({ success: true, data });
});

const listBatches = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.listBatches(req.query);
  res.status(200).json({ success: true, data });
});

const getBatchById = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.getBatchById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createBatch = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.createBatch(req.body);
  res.status(201).json({ success: true, data });
});

const updateBatch = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.updateBatch(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteBatch = asyncHandler(async (req, res) => {
  const data = await upcomingBatchService.deleteBatch(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listPublicBatches,
  listBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch
};
