const upcomingBatchRepository = require('../repositories/upcoming-batch.repository');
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

function mapBatch(item) {
  return {
    id: item.id,
    courseId: item.course_id,
    courseTitle: item.course_title,
    courseSlug: item.course_slug,
    name: item.name,
    startDate: item.start_date,
    endDate: item.end_date,
    timing: item.timing,
    timezone: item.timezone,
    description: item.description,
    sortOrder: item.sort_order,
    isActive: Boolean(item.is_active),
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listBatches(query, options = {}) {
  const { page, limit, offset } = getListInput(query);
  const input = {
    search: query.search,
    courseId: query.courseId,
    isActive: query.isActive,
    publicOnly: Boolean(options.publicOnly),
    limit,
    offset
  };

  const [items, total] = await Promise.all([
    upcomingBatchRepository.list(input),
    upcomingBatchRepository.count(input)
  ]);

  return {
    items: items.map(mapBatch),
    pagination: getPagination(page, limit, total)
  };
}

async function listPublicBatches(query) {
  return listBatches(query, { publicOnly: true });
}

async function getBatchById(id) {
  const item = await upcomingBatchRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Upcoming batch not found');
  }

  return mapBatch(item);
}

async function createBatch(payload) {
  const item = await upcomingBatchRepository.create(payload);
  return mapBatch(item);
}

async function updateBatch(id, payload) {
  const item = await upcomingBatchRepository.update(id, payload);

  if (!item) {
    throw new AppError(404, 'Upcoming batch not found');
  }

  return mapBatch(item);
}

async function deleteBatch(id) {
  const deleted = await upcomingBatchRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Upcoming batch not found');
  }

  return { deleted: true };
}

module.exports = {
  listBatches,
  listPublicBatches,
  getBatchById,
  createBatch,
  updateBatch,
  deleteBatch
};
