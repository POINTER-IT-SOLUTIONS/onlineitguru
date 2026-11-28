const courseTemplateRepository = require('../repositories/course-template.repository');
const AppError = require('../utils/app-error');

function safeParseTemplateData(data) {
  if (!data) {
    return null;
  }

  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}

function mapTemplate(item) {
  const parsedData = safeParseTemplateData(item.data);

  return {
    id: item.id,
    title: item.title,
    data: parsedData,
    rawData: item.data,
    courseDetails: parsedData && typeof parsedData === 'object' ? parsedData.courseDetails || {} : {},
    courseSections: parsedData && typeof parsedData === 'object' ? parsedData.courseSections || [] : [],
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listTemplates() {
  const items = await courseTemplateRepository.list();
  return items.map(mapTemplate);
}

async function getTemplateById(id) {
  const item = await courseTemplateRepository.findById(id);

  if (!item) {
    throw new AppError(404, 'Course template not found');
  }

  return mapTemplate(item);
}

async function updateTemplate(id, payload) {
  const existing = await courseTemplateRepository.findById(id);

  if (!existing) {
    throw new AppError(404, 'Course template not found');
  }

  let nextData;

  if (payload.data !== undefined) {
    nextData = typeof payload.data === 'string' ? payload.data : JSON.stringify(payload.data);
  } else {
    const parsed = safeParseTemplateData(existing.data);
    const merged = {
      ...(parsed && typeof parsed === 'object' ? parsed : {}),
      ...(payload.courseDetails !== undefined ? { courseDetails: payload.courseDetails } : {}),
      ...(payload.courseSections !== undefined ? { courseSections: payload.courseSections } : {})
    };
    nextData = JSON.stringify(merged);
  }

  const item = await courseTemplateRepository.update(id, {
    title: payload.title,
    data: nextData
  });

  return mapTemplate(item);
}

module.exports = {
  listTemplates,
  getTemplateById,
  updateTemplate
};
