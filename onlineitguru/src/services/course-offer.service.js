const courseOfferRepository = require('../repositories/course-offer.repository');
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

function mapOffer(item) {
  return {
    id: item.id,
    courseId: item.course_id,
    courseTitle: item.course_title,
    courseSlug: item.course_slug,
    fromDate: item.from_date,
    toDate: item.to_date,
    price: item.price,
    livePrice: item.live_price,
    message: item.message,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listOffers(query, options = {}) {
  const { page, limit, offset } = getListInput(query);
  const input = {
    search: query.search,
    courseId: query.courseId,
    publicOnly: Boolean(options.publicOnly),
    limit,
    offset
  };

  const [items, total] = await Promise.all([
    courseOfferRepository.list(input),
    courseOfferRepository.count(input)
  ]);

  return {
    items: items.map(mapOffer),
    pagination: getPagination(page, limit, total)
  };
}

async function listPublicOffers(query) {
  return listOffers(query, { publicOnly: true });
}

async function getOfferById(id, options = {}) {
  const item = await courseOfferRepository.findById(id, {
    publicOnly: Boolean(options.publicOnly)
  });

  if (!item) {
    throw new AppError(404, 'Course offer not found');
  }

  return mapOffer(item);
}

async function getPublicOfferById(id) {
  return getOfferById(id, { publicOnly: true });
}

async function createOffer(payload) {
  const item = await courseOfferRepository.create(payload);
  return mapOffer(item);
}

async function updateOffer(id, payload) {
  const item = await courseOfferRepository.update(id, payload);

  if (!item) {
    throw new AppError(404, 'Course offer not found');
  }

  return mapOffer(item);
}

async function deleteOffer(id) {
  const deleted = await courseOfferRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Course offer not found');
  }

  return { deleted: true };
}

module.exports = {
  listOffers,
  listPublicOffers,
  getOfferById,
  getPublicOfferById,
  createOffer,
  updateOffer,
  deleteOffer
};
