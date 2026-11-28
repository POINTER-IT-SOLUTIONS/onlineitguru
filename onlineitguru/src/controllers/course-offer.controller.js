const courseOfferService = require('../services/course-offer.service');
const asyncHandler = require('../utils/async-handler');

const listOffers = asyncHandler(async (req, res) => {
  const data = await courseOfferService.listOffers(req.query);
  res.status(200).json({ success: true, data });
});

const listPublicOffers = asyncHandler(async (req, res) => {
  const data = await courseOfferService.listPublicOffers(req.query);
  res.status(200).json({ success: true, data });
});

const getOfferById = asyncHandler(async (req, res) => {
  const data = await courseOfferService.getOfferById(req.params.id);
  res.status(200).json({ success: true, data });
});

const getPublicOfferById = asyncHandler(async (req, res) => {
  const data = await courseOfferService.getPublicOfferById(req.params.id);
  res.status(200).json({ success: true, data });
});

const createOffer = asyncHandler(async (req, res) => {
  const data = await courseOfferService.createOffer(req.body);
  res.status(201).json({ success: true, data });
});

const updateOffer = asyncHandler(async (req, res) => {
  const data = await courseOfferService.updateOffer(req.params.id, req.body);
  res.status(200).json({ success: true, data });
});

const deleteOffer = asyncHandler(async (req, res) => {
  const data = await courseOfferService.deleteOffer(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listOffers,
  listPublicOffers,
  getOfferById,
  getPublicOfferById,
  createOffer,
  updateOffer,
  deleteOffer
};
