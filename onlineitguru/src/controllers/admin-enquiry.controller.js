const adminEnquiryService = require('../services/admin-enquiry.service');
const asyncHandler = require('../utils/async-handler');

const listEnquiries = asyncHandler(async (req, res) => {
  const data = await adminEnquiryService.listEnquiries(req.query);
  res.status(200).json({ success: true, data });
});

const getEnquiryById = asyncHandler(async (req, res) => {
  const data = await adminEnquiryService.getEnquiryById(req.params.id);
  res.status(200).json({ success: true, data });
});

module.exports = {
  listEnquiries,
  getEnquiryById
};
