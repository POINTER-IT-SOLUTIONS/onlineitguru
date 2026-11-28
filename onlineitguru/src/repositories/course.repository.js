const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function list({ search, categorySlug, limit, offset }) {
  const filters = ['c.deleted_at IS NULL'];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT c.id, c.title, c.slug, c.status, c.extra_urls, c.description, c.preview_image,
            c.demo_video, c.category_id, c.duration, c.live_projects, c.training_format,
            c.price, c.course_template_id, c.rating, c.total_learners, c.resources, c.assignments, c.syllabus,
            c.total_reviews, c.live_price, c.subtitle, c.extra_url_title, c.youtube_demo,
            c.created_at, c.updated_at, c.course_type,
            cat.title AS category_title, cat.slug AS category_slug
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY c.updated_at DESC, c.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function count({ search, categorySlug }) {
  const filters = ['c.deleted_at IS NULL'];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findById(id) {
  const rows = await query(
    `SELECT c.id, c.title, c.slug, c.status, c.extra_urls, c.description, c.preview_image,
            c.demo_video, c.category_id, c.duration, c.live_projects, c.training_format,
            c.price, c.course_template_id, c.rating, c.total_learners, c.resources, c.assignments, c.syllabus,
            c.total_reviews, c.live_price, c.subtitle, c.extra_url_title, c.youtube_demo,
            c.created_at, c.updated_at, c.course_type,
            cat.title AS category_title, cat.slug AS category_slug
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE c.id = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [id]
  );

  return rows[0] || null;
}

async function findMasterCourseLinks(masterCourseId) {
  return query(
    `SELECT course_id
     FROM master_courses
     WHERE master_course_id = ?
       AND deleted_at IS NULL`,
    [masterCourseId]
  );
}

async function findCourseSections(courseId) {
  return query(
    `SELECT cs.id, cs.title, cs.section_id, cs.course_id, cs.position, cs.content, cs.view,
            cs.created_at, cs.updated_at,
            s.id AS linked_section_id,
            s.title AS linked_section_title,
            s.code AS linked_section_code,
            s.views AS linked_section_views,
            s.form AS linked_section_form,
            s.description AS linked_section_description,
            s.type AS linked_section_type,
            s.content AS linked_section_content,
            s.section_id AS linked_section_parent_id,
            s.fields AS linked_section_fields
     FROM course_sections cs
     LEFT JOIN sections s
       ON s.id = cs.section_id
      AND s.deleted_at IS NULL
     WHERE cs.course_id = ?
       AND cs.deleted_at IS NULL
     ORDER BY cs.position ASC, cs.created_at ASC`,
    [courseId]
  );
}

async function findBySlug(slug) {
  const rows = await query(
    `SELECT id, slug
     FROM courses
     WHERE slug = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
}

async function create(course) {
  await query(
    `INSERT INTO courses (
       id, title, slug, status, subtitle, description, preview_image, demo_video,
       category_id, duration, live_projects, training_format, price, course_template_id, live_price,
       rating, total_learners, resources, assignments, syllabus, total_reviews,
       extra_urls, extra_url_title, youtube_demo, course_type, created_at, updated_at
     ) VALUES (
       ?, ?, ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, NOW(), NOW()
     )`,
    [
      course.id,
      course.title,
      course.slug,
      course.status,
      course.subtitle,
      course.description,
      course.previewImage,
      course.demoVideo,
      course.categoryId,
      course.duration,
      course.liveProjects,
      course.trainingFormat,
      course.price,
      course.courseTemplateId,
      course.livePrice,
      course.rating,
      course.totalLearners,
      course.resources,
      course.assignments,
      course.syllabus,
      course.totalReviews,
      course.extraUrls,
      course.extraUrlTitle,
      course.youtubeDemo,
      course.courseType
    ]
  );

  return findById(course.id);
}

async function update(id, course) {
  const fields = [];
  const values = [];

  const fieldMap = {
    title: 'title',
    slug: 'slug',
    status: 'status',
    subtitle: 'subtitle',
    description: 'description',
    previewImage: 'preview_image',
    demoVideo: 'demo_video',
    categoryId: 'category_id',
    duration: 'duration',
    liveProjects: 'live_projects',
    trainingFormat: 'training_format',
    price: 'price',
    courseTemplateId: 'course_template_id',
    livePrice: 'live_price',
    rating: 'rating',
    totalLearners: 'total_learners',
    resources: 'resources',
    assignments: 'assignments',
    syllabus: 'syllabus',
    totalReviews: 'total_reviews',
    extraUrls: 'extra_urls',
    extraUrlTitle: 'extra_url_title',
    youtubeDemo: 'youtube_demo',
    courseType: 'course_type'
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (course[key] !== undefined) {
      fields.push(`${column} = ?`);
      values.push(course[key]);
    }
  }

  if (!fields.length) {
    return findById(id);
  }

  values.push(id);

  await query(
    `UPDATE courses
     SET ${fields.join(', ')}, updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    values
  );

  return findById(id);
}

async function remove(id) {
  const result = await query(
    `UPDATE courses
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE id = ?
       AND deleted_at IS NULL`,
    [id]
  );

  return result.affectedRows > 0;
}

async function replaceMasterCourseLinks(masterCourseId, selectedCourseIds = []) {
  await query(
    `UPDATE master_courses
     SET deleted_at = NOW()
     WHERE master_course_id = ?
       AND deleted_at IS NULL`,
    [masterCourseId]
  );

  for (const courseId of selectedCourseIds) {
    await query(
      `INSERT INTO master_courses (
         id, master_course_id, course_id, created_at, updated_at
       ) VALUES (?, ?, ?, NOW(), NOW())`,
      [randomUUID(), masterCourseId, courseId]
    );
  }
}

async function replaceCourseSections(courseId, sections = []) {
  await query(
    `UPDATE course_sections
     SET deleted_at = NOW(), updated_at = NOW()
     WHERE course_id = ?
       AND deleted_at IS NULL`,
    [courseId]
  );

  for (const item of sections) {
    await query(
      `INSERT INTO course_sections (
         id, title, section_id, course_id, position, content, view, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        randomUUID(),
        item.title || '',
        item.sectionId ?? item.section_id ?? null,
        courseId,
        item.position ?? 0,
        item.content ?? null,
        item.view || null
      ]
    );
  }
}

module.exports = {
  list,
  count,
  findById,
  findMasterCourseLinks,
  findCourseSections,
  findBySlug,
  create
  ,
  update,
  remove,
  replaceMasterCourseLinks,
  replaceCourseSections
};
