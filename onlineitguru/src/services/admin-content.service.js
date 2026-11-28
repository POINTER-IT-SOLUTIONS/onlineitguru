const adminContentRepository = require('../repositories/admin-content.repository');
const AppError = require('../utils/app-error');

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function mapContent(item, type) {
  return {
    id: item.id,
    type,
    title: item.title,
    slug: item.slug,
    featureImage: item.feature_image,
    categoryId: item.category_id || null,
    keywords: item.keywords,
    content: item.content,
    publishedAt: item.published_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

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

async function listContent(type, query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminContentRepository.listContent(type, {
      search: query.search,
      limit,
      offset
    }),
    adminContentRepository.countContent(type, {
      search: query.search
    })
  ]);

  return {
    items: items.map((item) => mapContent(item, type)),
    pagination: getPagination(page, limit, total)
  };
}

async function getContentById(type, id) {
  const item = await adminContentRepository.findContentById(type, id);

  if (!item) {
    throw new AppError(404, 'Content not found');
  }

  return mapContent(item, type);
}

async function createContent(type, payload) {
  const slug = payload.slug || slugify(payload.title);

  if (!slug) {
    throw new AppError(400, 'Content slug could not be generated');
  }

  const existing = await adminContentRepository.findContentBySlug(type, slug);

  if (existing) {
    throw new AppError(409, 'Slug is already in use');
  }

  const item = await adminContentRepository.createContent(type, {
    ...payload,
    slug
  });

  return mapContent(item, type);
}

async function updateContent(type, id, payload) {
  const existing = await adminContentRepository.findContentById(type, id);

  if (!existing) {
    throw new AppError(404, 'Content not found');
  }

  if (payload.slug) {
    const slugOwner = await adminContentRepository.findContentBySlug(type, payload.slug);

    if (slugOwner && slugOwner.id !== id) {
      throw new AppError(409, 'Slug is already in use');
    }
  }

  const item = await adminContentRepository.updateContent(type, id, payload);
  return mapContent(item, type);
}

async function deleteContent(type, id) {
  const deleted = await adminContentRepository.deleteContent(type, id);

  if (!deleted) {
    throw new AppError(404, 'Content not found');
  }

  return { deleted: true };
}

module.exports = {
  listContent,
  getContentById,
  createContent,
  updateContent,
  deleteContent
};
