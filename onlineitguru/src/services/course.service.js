const { randomUUID } = require('crypto');

const courseRepository = require('../repositories/course.repository');
const courseTemplateRepository = require('../repositories/course-template.repository');
const AppError = require('../utils/app-error');

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function getPagination(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit)
  };
}

function parseJsonArray(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== 'string') {
    return undefined;
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

function normalizeCoursePayload(payload) {
  const selectedCourses = parseJsonArray(payload.selectedCourses);
  const sections = parseJsonArray(payload.sections) ?? parseJsonArray(payload.courseSections);

  return {
    title: payload.title,
    slug: payload.slug,
    status: payload.status || 'active',
    subtitle: payload.subtitle ?? payload.subTitle ?? null,
    description: payload.description ?? payload.courseOverview ?? null,
    previewImage: payload.previewImage ?? null,
    demoVideo: payload.demoVideo ?? null,
    categoryId: payload.categoryId ?? null,
    courseTemplateId: payload.courseTemplateId ?? null,
    duration: payload.duration ?? null,
    liveProjects: payload.liveProjects ?? null,
    trainingFormat: payload.trainingFormat ?? null,
    price: payload.price ?? payload.selfPacedPrice ?? null,
    livePrice: payload.livePrice ?? payload.liveOnlinePrice ?? null,
    rating: payload.rating ?? null,
    totalLearners: payload.totalLearners ?? null,
    resources: payload.resources ?? payload.downloadableResources ?? null,
    assignments: payload.assignments ?? null,
    syllabus: payload.syllabus ?? null,
    totalReviews: payload.totalReviews ?? null,
    extraUrls: payload.extraUrls ?? null,
    extraUrlTitle: payload.extraUrlTitle ?? null,
    youtubeDemo: payload.youtubeDemo ?? payload.youtubeDemoUrl ?? null,
    courseType: payload.courseType ?? payload.type ?? null,
    selectedCourses: selectedCourses ?? (Array.isArray(payload.selectedCourses) ? payload.selectedCourses : []),
    sections:
      sections ??
      (Array.isArray(payload.sections)
        ? payload.sections
        : Array.isArray(payload.courseSections)
          ? payload.courseSections
          : undefined)
  };
}

async function attachSelectedCourses(course) {
  const selectedCourses = await courseRepository.findMasterCourseLinks(course.id);
  const courseSections = await courseRepository.findCourseSections(course.id);
  return {
    ...course,
    selected_courses: selectedCourses.map((item) => item.course_id),
    course_sections: courseSections
  };
}

function mapCourseSection(section) {
  return {
    id: section.id,
    title: section.title,
    sectionId: section.section_id,
    courseId: section.course_id,
    position: section.position,
    content: section.content,
    view: section.view,
    section: section.linked_section_id
      ? {
          id: section.linked_section_id,
          title: section.linked_section_title,
          code: section.linked_section_code,
          views: section.linked_section_views,
          form: section.linked_section_form,
          description: section.linked_section_description,
          type: section.linked_section_type,
          content: section.linked_section_content,
          sectionId: section.linked_section_parent_id,
          fields: section.linked_section_fields
        }
      : null,
    createdAt: section.created_at,
    updatedAt: section.updated_at
  };
}

function mapCourse(course) {
  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    status: course.status,
    subtitle: course.subtitle,
    subTitle: course.subtitle,
    description: course.description,
    courseOverview: course.description,
    previewImage: course.preview_image,
    demoVideo: course.demo_video,
    categoryId: course.category_id,
    category: course.category_id
      ? {
          id: course.category_id,
          title: course.category_title,
          slug: course.category_slug
        }
      : null,
    courseTemplateId: course.course_template_id,
    duration: course.duration,
    liveProjects: course.live_projects,
    trainingFormat: course.training_format,
    price: course.price,
    selfPacedPrice: course.price,
    livePrice: course.live_price,
    liveOnlinePrice: course.live_price,
    rating: course.rating,
    totalLearners: course.total_learners,
    resources: course.resources,
    downloadableResources: course.resources,
    assignments: course.assignments,
    syllabus: course.syllabus,
    totalReviews: course.total_reviews,
    extraUrls: course.extra_urls,
    extraUrlTitle: course.extra_url_title,
    youtubeDemo: course.youtube_demo,
    youtubeDemoUrl: course.youtube_demo,
    courseType: course.course_type,
    type: course.course_type,
    selectedCourses: course.selected_courses || [],
    courseSections: (course.course_sections || []).map(mapCourseSection),
    createdAt: course.created_at,
    updatedAt: course.updated_at
  };
}

function safeParseTemplateData(data) {
  if (!data) {
    return null;
  }

  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function buildCourseSectionsFromTemplate(template, courseId) {
  const parsed = safeParseTemplateData(template?.data);
  const templateSections = parsed?.courseSections || [];

  return templateSections.map((item, index) => ({
    title: item.title || '',
    sectionId: item.section?.id || item.sectionId || item.section_id || null,
    courseId,
    position: item.position ?? index,
    content: item.content ?? null,
    view: item.view || null
  }));
}

function normalizeCourseSections(sections = [], courseId) {
  return sections.map((item, index) => ({
    title: item.title || '',
    sectionId: item.sectionId ?? item.section_id ?? item.section?.id ?? null,
    courseId,
    position: item.position ?? index,
    content:
      item.content === undefined || item.content === null
        ? null
        : typeof item.content === 'string'
          ? item.content
          : JSON.stringify(item.content),
    view: item.view ?? null
  }));
}

function validateCourseSections(sections, source) {
  for (const [index, item] of sections.entries()) {
    if (!item.sectionId) {
      throw new AppError(400, `${source} section at index ${index} is missing section_id`);
    }
  }

  return sections;
}

async function listCourses(query) {
  const page = Number(query.page || 1);
  const limit = Number(query.limit || 10);
  const offset = (page - 1) * limit;

  const [items, total] = await Promise.all([
    courseRepository.list({
      search: query.search,
      categorySlug: query.category,
      limit,
      offset
    }),
    courseRepository.count({
      search: query.search,
      categorySlug: query.category
    })
  ]);

  const mapped = await Promise.all(items.map(async (item) => mapCourse(await attachSelectedCourses(item))));

  return {
    items: mapped,
    pagination: getPagination(page, limit, total)
  };
}

async function getCourseById(id) {
  const course = await courseRepository.findById(id);

  if (!course) {
    throw new AppError(404, 'Course not found');
  }

  return mapCourse(await attachSelectedCourses(course));
}

async function createCourse(payload) {
  const normalized = normalizeCoursePayload(payload);
  const slug = normalized.slug || slugify(normalized.title);

  if (!slug) {
    throw new AppError(400, 'Course slug could not be generated');
  }

  const existingCourse = await courseRepository.findBySlug(slug);

  if (existingCourse) {
    throw new AppError(409, 'Course slug is already in use');
  }

  let selectedTemplate = null;

  if (normalized.courseTemplateId) {
    selectedTemplate = await courseTemplateRepository.findById(normalized.courseTemplateId);

    if (!selectedTemplate) {
      throw new AppError(404, 'Course template not found');
    }
  }

  const course = await courseRepository.create({
    id: randomUUID(),
    title: normalized.title,
    slug,
    status: normalized.status,
    subtitle: normalized.subtitle,
    description: normalized.description,
    previewImage: normalized.previewImage,
    demoVideo: normalized.demoVideo,
    categoryId: normalized.categoryId,
    duration: normalized.duration,
    liveProjects: normalized.liveProjects,
    trainingFormat: normalized.trainingFormat,
    price: normalized.price,
    livePrice: normalized.livePrice,
    rating: normalized.rating,
    totalLearners: normalized.totalLearners,
    resources: normalized.resources,
    assignments: normalized.assignments,
    syllabus: normalized.syllabus,
    totalReviews: normalized.totalReviews,
    extraUrls: normalized.extraUrls,
    extraUrlTitle: normalized.extraUrlTitle,
    youtubeDemo: normalized.youtubeDemo,
    courseType: normalized.courseType
    ,
    courseTemplateId: normalized.courseTemplateId
  });

  if (normalized.selectedCourses.length) {
    await courseRepository.replaceMasterCourseLinks(course.id, normalized.selectedCourses);
  }

  if (normalized.sections !== undefined) {
    await courseRepository.replaceCourseSections(
      course.id,
      validateCourseSections(
        normalizeCourseSections(normalized.sections, course.id),
        'Request'
      )
    );
  } else if (selectedTemplate) {
    await courseRepository.replaceCourseSections(
      course.id,
      validateCourseSections(
        buildCourseSectionsFromTemplate(selectedTemplate, course.id),
        'Course template'
      )
    );
  }

  return getCourseById(course.id);
}

async function updateCourse(id, payload) {
  const existing = await courseRepository.findById(id);

  if (!existing) {
    throw new AppError(404, 'Course not found');
  }

  const normalized = normalizeCoursePayload(payload);

  if (normalized.slug) {
    const slugOwner = await courseRepository.findBySlug(normalized.slug);

    if (slugOwner && slugOwner.id !== id) {
      throw new AppError(409, 'Course slug is already in use');
    }
  }

  let selectedTemplate = null;

  if (normalized.courseTemplateId) {
    selectedTemplate = await courseTemplateRepository.findById(normalized.courseTemplateId);

    if (!selectedTemplate) {
      throw new AppError(404, 'Course template not found');
    }
  }

  await courseRepository.update(id, normalized);

  if (payload.selectedCourses !== undefined) {
    await courseRepository.replaceMasterCourseLinks(id, normalized.selectedCourses);
  }

  if (payload.sections !== undefined || payload.courseSections !== undefined) {
    await courseRepository.replaceCourseSections(
      id,
      validateCourseSections(
        normalizeCourseSections(normalized.sections, id),
        'Request'
      )
    );
  } else if (payload.courseTemplateId !== undefined) {
    await courseRepository.replaceCourseSections(
      id,
      selectedTemplate
        ? validateCourseSections(
            buildCourseSectionsFromTemplate(selectedTemplate, id),
            'Course template'
          )
        : []
    );
  }

  return getCourseById(id);
}

async function deleteCourse(id) {
  const deleted = await courseRepository.remove(id);

  if (!deleted) {
    throw new AppError(404, 'Course not found');
  }

  await courseRepository.replaceMasterCourseLinks(id, []);
  await courseRepository.replaceCourseSections(id, []);

  return { deleted: true };
}

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};
