const adminReviewService = require('../services/admin-review.service');
const asyncHandler = require('../utils/async-handler');

const listReviews = asyncHandler(async (req, res) => {
  const data = await adminReviewService.listReviews(req.query);
  res.status(200).json({ success: true, data });
});

const getReviewById = asyncHandler(async (req, res) => {
  const data = await adminReviewService.getReviewById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createReview = asyncHandler(async (req, res) => {
  const data = await adminReviewService.createReview(req.body);
  res.status(201).json({ success: true, data });
});

const updateReview = asyncHandler(async (req, res) => {
  const data = await adminReviewService.updateReview(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteReview = asyncHandler(async (req, res) => {
  const data = await adminReviewService.deleteReview(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listReviews,
  getReviewById,
  createReview,
  updateReview,
  deleteReview
};
