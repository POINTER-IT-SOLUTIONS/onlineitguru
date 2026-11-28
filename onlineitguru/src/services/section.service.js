const sectionRepository = require('../repositories/section.repository');
const AppError = require('../utils/app-error');

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function mapSection(item) {
  return {
    id: item.id,
    title: item.title,
    code: item.code,
    view: item.views,
    views: item.views,
    form: item.form,
    description: item.description,
    type: item.type,
    content: item.content,
    sectionId: item.section_id,
    fields: item.fields,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listSections(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const offset = (page - 1) * limit;

  const [items, total] = await Promise.all([
    sectionRepository.list({
      search: query.search,
      limit,
      offset
    }),
    sectionRepository.count({
      search: query.search
    })
  ]);

  return {
    items: items.map(mapSection),
    pagination: getPagination(page, limit, total)
  };
}

async function getSectionById(id) {
  const item = await sectionRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Section not found');
  }

  return mapSection(item);
}

async function createSection(payload) {
  const item = await sectionRepository.create(payload);
  return mapSection(item);
}

async function updateSection(id, payload) {
  const existing = await sectionRepository.findById(id);

  if (!existing) {
    throw new AppError(404, 'Section not found');
  }

  const item = await sectionRepository.update(id, payload);
  return mapSection(item);
}

async function deleteSection(id) {
  const deleted = await sectionRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Section not found');
  }

  return { deleted: true };
}

module.exports = {
  listSections,
  getSectionById,
  createSection,
  updateSection,
  deleteSection
};
