const linkedinReviewService = require('../services/linkedin-review.service');
const asyncHandler = require('../utils/async-handler');

const getOauthUrl = asyncHandler(async (req, res) => {
  const authorizationUrl = linkedinReviewService.getLinkedinAuthUrl();
  res.status(200).json({ success: true, data: { authorizationUrl } });
});

const oauthCallback = asyncHandler(async (req, res) => {
  if (!req.query.code) {
    res.status(400).json({
      success: false,
      message: req.query.error_description || req.query.error || 'LinkedIn authorization code is required'
    });
    return;
  }

  const data = await linkedinReviewService.exchangeLinkedinCode(req.query.code);
  res.status(200).json({ success: true, data });
});

const syncOrganizationPosts = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.syncLinkedinOrganizationPosts(req.body || {});
  res.status(200).json({ success: true, data });
});

const listPublicReviews = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.listPublicReviews(req.query);
  res.status(200).json({ success: true, data });
});

const getPublicReviewById = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.getPublicReviewById(req.params.id);
  res.status(200).json({ success: true, data });
});

const listAdminReviews = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.listAdminReviews(req.query);
  res.status(200).json({ success: true, data });
});

const getAdminReviewById = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.getAdminReviewById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createReview = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.createReview(req.body);
  res.status(201).json({ success: true, data });
});

const updateReview = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.updateReview(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteReview = asyncHandler(async (req, res) => {
  const data = await linkedinReviewService.deleteReview(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  getOauthUrl,
  oauthCallback,
  syncOrganizationPosts,
  listPublicReviews,
  getPublicReviewById,
  listAdminReviews,
  getAdminReviewById,
  createReview,
  updateReview,
  deleteReview
};
