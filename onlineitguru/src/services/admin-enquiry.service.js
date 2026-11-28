const adminEnquiryRepository = require('../repositories/admin-enquiry.repository');
const AppError = require('../utils/app-error');

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function getListInput(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

function parseCustomValues(value) {
  if (!value) {
    return {};
  }

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (_) {
    return { raw: value };
  }
}

function mapEnquiry(item) {
  const customValues = parseCustomValues(item.custom_values);

  return {
    id: item.id,
    name: item.person,
    email: item.email,
    phone: item.phone,
    companyName: item.organization,
    course: item.course || customValues.course || null,
    selfPaced: item.self_paced === null || item.self_paced === undefined
      ? customValues.selfPaced ?? null
      : Boolean(item.self_paced),
    livePrice: item.live_price === null || item.live_price === undefined
      ? customValues.livePrice ?? null
      : Number(item.live_price),
    message: customValues.message || null,
    country: customValues.country || null,
    countryCode: customValues.countryCode || null,
    source: item.website || customValues.source || null,
    customValues,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listEnquiries(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminEnquiryRepository.list({
      search: query.search,
      limit,
      offset
    }),
    adminEnquiryRepository.count({
      search: query.search
    })
  ]);

  return {
    items: items.map(mapEnquiry),
    pagination: getPagination(page, limit, total)
  };
}

async function getEnquiryById(id) {
  const item = await adminEnquiryRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Enquiry not found');
  }

  return mapEnquiry(item);
}

module.exports = {
  listEnquiries,
  getEnquiryById
};
