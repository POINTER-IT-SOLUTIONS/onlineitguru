const { randomUUID } = require('crypto');

const { query } = require('../db/mysql');

async function findCategories() {
  return query(
    `SELECT id, title, subtitle, slug, description, image, position, created_at, updated_at
     FROM categories
     WHERE deleted_at IS NULL
     ORDER BY position ASC, title ASC`
  );
}

async function findCategoryBySlug(slug) {
  const rows = await query(
    `SELECT id, title, subtitle, slug, description, image, position, created_at, updated_at
     FROM categories
     WHERE slug = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
}

async function findFeaturedMasterPrograms(limit = 4) {
  return query(
    `SELECT c.id, c.title, c.slug, c.subtitle, c.description, c.preview_image,
            c.duration, c.live_projects, c.training_format, c.rating, c.total_learners,
            c.resources, c.assignments, c.total_reviews, c.price, c.live_price,
            c.created_at, c.updated_at,
            cat.id AS category_id, cat.title AS category_title, cat.slug AS category_slug,
            COUNT(DISTINCT mc.course_id) AS course_count
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     LEFT JOIN master_courses mc
       ON mc.master_course_id = c.id
      AND mc.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
       AND (c.title LIKE '%Masters Program%' OR c.title LIKE '%Master Program%')
     GROUP BY c.id, c.title, c.slug, c.subtitle, c.description, c.preview_image,
              c.duration, c.live_projects, c.training_format, c.rating, c.total_learners,
              c.resources, c.assignments, c.total_reviews, c.price, c.live_price,
              c.created_at, c.updated_at, cat.id, cat.title, cat.slug
     ORDER BY c.updated_at DESC, c.created_at DESC
     LIMIT ?`,
    [limit]
  );
}

async function findMasterCourses({ categorySlug, search, limit, offset }) {
  const filters = [
    'c.deleted_at IS NULL',
    "(c.title LIKE '%Masters Program%' OR c.title LIKE '%Master Program%')"
  ];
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
    `SELECT c.id, c.title, c.slug, c.status, c.subtitle, c.description, c.preview_image,
            c.demo_video, c.duration, c.live_projects, c.training_format, c.price, c.live_price,
            c.rating, c.total_learners, c.resources, c.assignments, c.total_reviews, c.youtube_demo,
            c.course_type, c.created_at, c.updated_at,
            cat.id AS category_id, cat.title AS category_title, cat.slug AS category_slug,
            COUNT(DISTINCT cs.id) AS section_count,
            COUNT(DISTINCT mc.course_id) AS course_count
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     LEFT JOIN course_sections cs
       ON cs.course_id = c.id
      AND cs.deleted_at IS NULL
     LEFT JOIN master_courses mc
       ON mc.master_course_id = c.id
      AND mc.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     GROUP BY c.id, c.title, c.slug, c.status, c.subtitle, c.description, c.preview_image,
              c.demo_video, c.duration, c.live_projects, c.training_format, c.price, c.live_price,
              c.rating, c.total_learners, c.resources, c.assignments, c.total_reviews, c.youtube_demo,
              c.course_type, c.created_at, c.updated_at, cat.id, cat.title, cat.slug
     ORDER BY c.updated_at DESC, c.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countMasterCourses({ categorySlug, search }) {
  const filters = [
    'c.deleted_at IS NULL',
    "(c.title LIKE '%Masters Program%' OR c.title LIKE '%Master Program%')"
  ];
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

async function findCourses({ categorySlug, search, limit, offset }) {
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
    `SELECT c.id, c.title, c.slug, c.status, c.subtitle, c.description, c.preview_image,
            c.demo_video, c.duration, c.live_projects, c.training_format, c.price, c.live_price,
            c.rating, c.total_learners, c.resources, c.assignments, c.total_reviews, c.youtube_demo,
            c.course_type, c.created_at, c.updated_at,
            cat.id AS category_id, cat.title AS category_title, cat.slug AS category_slug,
            (SELECT COUNT(*) FROM course_sections cs WHERE cs.course_id = c.id AND cs.deleted_at IS NULL) AS section_count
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

async function findFeaturedCourses(limit = 4) {
  return query(
    `SELECT c.id, c.title, c.slug, c.status, c.subtitle, c.description, c.preview_image,
            c.demo_video, c.duration, c.live_projects, c.training_format, c.price, c.live_price,
            c.rating, c.total_learners, c.resources, c.assignments, c.total_reviews, c.youtube_demo,
            c.course_type, c.created_at, c.updated_at,
            cat.id AS category_id, cat.title AS category_title, cat.slug AS category_slug
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
       AND c.title NOT LIKE '%Masters Program%'
       AND c.title NOT LIKE '%Master Program%'
     ORDER BY c.total_learners DESC, c.updated_at DESC
     LIMIT ?`,
    [limit]
  );
}

async function countCourses({ categorySlug, search }) {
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

async function findLatestPosts(limit = 4) {
  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, posted_at, created_at, updated_at
     FROM posts
     WHERE deleted_at IS NULL
     ORDER BY COALESCE(posted_at, created_at) DESC
     LIMIT ?`,
    [limit]
  );
}

async function findPosts({ search, limit, offset }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, posted_at, created_at, updated_at
     FROM posts
     WHERE ${filters.join(' AND ')}
     ORDER BY COALESCE(posted_at, created_at) DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countPosts({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM posts
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findLatestTutorials(limit = 3) {
  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, published_at, created_at, updated_at
     FROM tutorials
     WHERE deleted_at IS NULL
     ORDER BY COALESCE(published_at, created_at) DESC
     LIMIT ?`,
    [limit]
  );
}

async function findTutorials({ search, limit, offset }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, published_at, created_at, updated_at
     FROM tutorials
     WHERE ${filters.join(' AND ')}
     ORDER BY COALESCE(published_at, created_at) DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countTutorials({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM tutorials
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findLatestInterviewQuestions(limit = 3) {
  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, published_at, created_at, updated_at
     FROM interview_questions
     WHERE deleted_at IS NULL
     ORDER BY COALESCE(published_at, created_at) DESC
     LIMIT ?`,
    [limit]
  );
}

async function findInterviewQuestions({ search, limit, offset }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT id, title, slug, feature_image, category_id, keywords, content, published_at, created_at, updated_at
     FROM interview_questions
     WHERE ${filters.join(' AND ')}
     ORDER BY COALESCE(published_at, created_at) DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countInterviewQuestions({ search }) {
  const filters = ['deleted_at IS NULL'];
  const params = [];

  if (search) {
    filters.push('(title LIKE ? OR slug LIKE ? OR keywords LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM interview_questions
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findCourseBySlug(slug) {
  const rows = await query(
    `SELECT c.id, c.title, c.slug, c.status, c.extra_urls, c.description, c.preview_image,
            c.demo_video, c.category_id, c.duration, c.live_projects, c.training_format,
            c.price, c.rating, c.total_learners, c.resources, c.assignments, c.syllabus,
            c.total_reviews, c.live_price, c.subtitle, c.extra_url_title, c.youtube_demo,
            c.created_at, c.updated_at, c.course_type,
            cat.title AS category_title, cat.slug AS category_slug
     FROM courses c
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE c.slug = ?
       AND c.deleted_at IS NULL
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
}

async function findCourseSections(courseId) {
  return query(
    `SELECT cs.id, cs.title, cs.section_id, cs.course_id, cs.position, cs.content, cs.view,
            cs.created_at, cs.updated_at,
            s.id AS linked_section_id,
            s.title AS linked_section_title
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

async function findCourseReviews(courseId) {
  return query(
    `SELECT cr.id, cr.course_id, cr.user_id, cr.user_name, cr.rating, cr.review, cr.status, cr.created_at, cr.updated_at,
            u.avatar AS user_avatar, u.social_type AS user_social_type, u.linkedin_url AS user_linkedin_url
     FROM course_reviews cr
     LEFT JOIN users u ON u.id = cr.user_id AND u.deleted_at IS NULL
     WHERE cr.course_id = ?
       AND cr.deleted_at IS NULL
       AND (LOWER(cr.status) = 'approved' OR cr.status IS NULL)
       AND cr.user_name IS NOT NULL
       AND LENGTH(TRIM(cr.review)) >= 1
     ORDER BY cr.created_at DESC`,
    [courseId]
  );
}

async function findReviews({ categorySlug, search, limit, offset }) {
  const filters = [
    'cr.deleted_at IS NULL',
    "(cr.status = 'approved' OR cr.status IS NULL)",
    "cr.user_name IS NOT NULL AND LENGTH(TRIM(cr.user_name)) > 1",
    "cr.user_name NOT LIKE '%waitfor%' AND cr.user_name NOT LIKE '%sleep%'",
    "LENGTH(TRIM(cr.review)) > 10"
  ];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(cr.user_name LIKE ? OR cr.review LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  params.push(limit, offset);

  return query(
    `SELECT cr.id, cr.course_id, cr.user_id, cr.user_name, cr.rating, cr.review,
            cr.status, cr.created_at, cr.updated_at,
            c.title AS course_title, c.slug AS course_slug,
            u.avatar AS user_avatar, u.social_type AS user_social_type, u.linkedin_url AS user_linkedin_url
     FROM course_reviews cr
     LEFT JOIN courses c
       ON c.id = cr.course_id
      AND c.deleted_at IS NULL
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     LEFT JOIN users u ON u.id = cr.user_id AND u.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}
     ORDER BY cr.created_at DESC
     LIMIT ? OFFSET ?`,
    params
  );
}

async function countReviews({ categorySlug, search }) {
  const filters = [
    'cr.deleted_at IS NULL',
    "(cr.status = 'approved' OR cr.status IS NULL)",
    "cr.user_name IS NOT NULL AND LENGTH(TRIM(cr.user_name)) > 1",
    "cr.user_name NOT LIKE '%waitfor%' AND cr.user_name NOT LIKE '%sleep%'",
    "LENGTH(TRIM(cr.review)) > 10"
  ];
  const params = [];

  if (categorySlug) {
    filters.push('cat.slug = ?');
    params.push(categorySlug);
  }

  if (search) {
    filters.push('(cr.user_name LIKE ? OR cr.review LIKE ? OR c.title LIKE ? OR c.slug LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const rows = await query(
    `SELECT COUNT(*) AS total
     FROM course_reviews cr
     LEFT JOIN courses c
       ON c.id = cr.course_id
      AND c.deleted_at IS NULL
     LEFT JOIN categories cat
       ON cat.id = c.category_id
      AND cat.deleted_at IS NULL
     WHERE ${filters.join(' AND ')}`,
    params
  );

  return Number(rows[0]?.total || 0);
}

async function findCourseOffers(courseId) {
  return query(
    `SELECT id, course_id, from_date, to_date, price, live_price, message, created_at, updated_at
     FROM course_offers
     WHERE course_id = ?
       AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [courseId]
  );
}

async function findPageBySlug(slug) {
  const rows = await query(
    `SELECT id, title, slug, keywords, content, published_at, created_at, updated_at
     FROM pages
     WHERE slug = ?
       AND deleted_at IS NULL
     LIMIT 1`,
    [slug]
  );

  return rows[0] || null;
}

async function findPages() {
  return query(
    `SELECT id, title, slug, keywords, content, published_at, created_at, updated_at
     FROM pages
     WHERE deleted_at IS NULL
     ORDER BY COALESCE(published_at, created_at) DESC, created_at DESC`
  );
}

async function findSeoPageByPathCandidates(candidates) {
  if (!candidates.length) {
    return null;
  }

  const placeholders = candidates.map(() => '?').join(', ');
  const rows = await query(
    `SELECT id, path, object, object_id, robot_index, robot_follow, canonical_url, title,
            title_source, description, description_source, change_frequency, priority,
            \`schema\`, focus_keyword, tags, created_at, updated_at
     FROM seo_pages
     WHERE path IN (${placeholders})
        OR canonical_url IN (${placeholders})
     ORDER BY updated_at DESC, created_at DESC
     LIMIT 1`,
    [...candidates, ...candidates]
  );

  return rows[0] || null;
}

async function findSeoPageByObject({ object, objectId }) {
  const rows = await query(
    `SELECT id, path, object, object_id, robot_index, robot_follow, canonical_url, title,
            title_source, description, description_source, change_frequency, priority,
            \`schema\`, focus_keyword, tags, created_at, updated_at
     FROM seo_pages
     WHERE object = ?
       AND object_id = ?
     ORDER BY updated_at DESC, created_at DESC
     LIMIT 1`,
    [object, objectId]
  );

  return rows[0] || null;
}

async function findSeoPageMetaTags(seoPageId) {
  return query(
    `SELECT spmt.id, spmt.content, smt.id AS seo_meta_tag_id, smt.name, smt.property, smt.group,
            smt.input_type, smt.visibility
     FROM seo_page_meta_tags spmt
     INNER JOIN seo_meta_tags smt
       ON smt.id = spmt.seo_meta_tag_id
      AND smt.status = 'active'
     WHERE spmt.seo_page_id = ?
     ORDER BY smt.id ASC, spmt.id ASC`,
    [seoPageId]
  );
}

async function findSeoLinkTags(seoPageId) {
  return query(
    `SELECT id, rel, href, status, page_id, created_at, updated_at
     FROM seo_link_tags
     WHERE page_id = ?
       AND status = 'active'
     ORDER BY id ASC`,
    [seoPageId]
  );
}

async function findSeoPageImages(seoPageId) {
  return query(
    `SELECT id, page_id, src, title, caption, location, created_at, updated_at
     FROM seo_page_images
     WHERE page_id = ?
     ORDER BY id ASC`,
    [seoPageId]
  );
}

async function findSeoSettings() {
  return query(
    `SELECT id, label, \`key\`, value, description, status, \`group\`, created_at, updated_at
     FROM seo_settings
     WHERE status = 'active'
     ORDER BY id ASC`
  );
}

async function createLead({
  person,
  email,
  phone,
  title,
  organization,
  website,
  course,
  selfPaced,
  livePrice,
  message
}) {
  const id = randomUUID();

  await query(
    `INSERT INTO leads (
       id, person, email, phone, title, organization, website, course, self_paced, live_price,
       custom_values, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      id,
      person,
      email,
      phone || null,
      title || null,
      organization || null,
      website || null,
      course || null,
      selfPaced === undefined ? null : (selfPaced ? 1 : 0),
      livePrice === undefined || livePrice === null ? null : livePrice,
      message || null
    ]
  );

  return { id };
}

async function createReview({ courseId, userId, userName, rating, review }) {
  const id = randomUUID();

  await query(
    `INSERT INTO course_reviews (
       id, course_id, user_id, user_name, rating, review,
       status, created_at, updated_at
     ) VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
    [id, courseId, userId, userName, rating, review]
  );

  return { id };
}

async function findActiveGlobalOffer() {
  const rows = await query(
    `SELECT id, from_date, to_date, price, live_price, message, created_at, updated_at
     FROM course_offers
     WHERE course_id IS NULL
       AND deleted_at IS NULL
       AND CURDATE() BETWEEN DATE(from_date) AND DATE(to_date)
     ORDER BY created_at DESC
     LIMIT 1`
  );

  return rows[0] || null;
}

module.exports = {
  findCategories,
  findCategoryBySlug,
  findFeaturedMasterPrograms,
  findMasterCourses,
  countMasterCourses,
  findCourses,
  findFeaturedCourses,
  countCourses,
  findLatestPosts,
  findPosts,
  countPosts,
  findLatestTutorials,
  findTutorials,
  countTutorials,
  findLatestInterviewQuestions,
  findInterviewQuestions,
  countInterviewQuestions,
  findCourseBySlug,
  findCourseSections,
  findCourseReviews,
  findReviews,
  countReviews,
  findCourseOffers,
  findPages,
  findPageBySlug,
  findSeoPageByPathCandidates,
  findSeoPageByObject,
  findSeoPageMetaTags,
  findSeoLinkTags,
  findSeoPageImages,
  findSeoSettings,
  createLead,
  createReview,
  findActiveGlobalOffer
};
