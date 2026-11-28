const categoryRepository = require('../repositories/category.repository');
const AppError = require('../utils/app-error');

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function mapCategory(item) {
  return {
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    categoryId: item.category_id,
    description: item.description,
    image: item.image,
    slug: item.slug,
    position: item.position,
    createdBy: item.created_by,
    updatedBy: item.updated_by,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listCategories(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const offset = (page - 1) * limit;

  const [items, total] = await Promise.all([
    categoryRepository.list({
      search: query.search,
      limit,
      offset
    }),
    categoryRepository.count({
      search: query.search
    })
  ]);

  return {
    items: items.map(mapCategory),
    pagination: getPagination(page, limit, total)
  };
}

async function getCategoryById(id) {
  const item = await categoryRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Category not found');
  }

  return mapCategory(item);
}

async function createCategory(payload) {
  const item = await categoryRepository.create(payload);
  return mapCategory(item);
}

async function updateCategory(id, payload) {
  const existing = await categoryRepository.findById(id);

  if (!existing) {
    throw new AppError(404, 'Category not found');
  }

  const item = await categoryRepository.update(id, payload);
  return mapCategory(item);
}

async function deleteCategory(id) {
  const deleted = await categoryRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Category not found');
  }

  return { deleted: true };
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
