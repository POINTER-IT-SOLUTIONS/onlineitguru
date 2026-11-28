const adminReviewRepository = require('../repositories/admin-review.repository');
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

function mapReview(item) {
  return {
    id: item.id,
    courseId: item.course_id,
    courseTitle: item.course_title,
    courseSlug: item.course_slug,
    userId: item.user_id,
    userName: item.user_name,
    rating: item.rating,
    review: item.review,
    status: item.status,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listReviews(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminReviewRepository.list({
      search: query.search,
      categorySlug: query.category,
      limit,
      offset
    }),
    adminReviewRepository.count({
      search: query.search,
      categorySlug: query.category
    })
  ]);

  return {
    items: items.map(mapReview),
    pagination: getPagination(page, limit, total)
  };
}

async function getReviewById(id) {
  const item = await adminReviewRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Review not found');
  }

  return mapReview(item);
}

async function createReview(payload) {
  const item = await adminReviewRepository.create(payload);
  return mapReview(item);
}

async function updateReview(id, payload) {
  const existing = await adminReviewRepository.findById(id);

  if (!existing) {
    throw new AppError(404, 'Review not found');
  }

  const item = await adminReviewRepository.update(id, payload);
  return mapReview(item);
}

async function deleteReview(id) {
  const deleted = await adminReviewRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Review not found');
  }

  return { deleted: true };
}

module.exports = {
  listReviews,
  getReviewById,
  createReview,
  updateReview,
  deleteReview
};
