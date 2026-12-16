const publicRepository = require('../repositories/public.repository');
const trainerRepository = require('../repositories/trainer.repository');
const { env } = require('../config/env');
const mailService = require('./mail.service');
const AppError = require('../utils/app-error');

function applyGlobalDiscount(course, globalOffer) {
  return course;
}

function mapCourseListItem(course) {
  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    status: course.status,
    subtitle: course.subtitle,
    description: course.description,
    previewImage: course.preview_image,
    demoVideo: course.demo_video,
    duration: course.duration,
    liveProjects: course.live_projects,
    trainingFormat: course.training_format,
    price: course.price,
    livePrice: course.live_price,
    rating: course.rating,
    totalLearners: course.total_learners,
    resources: course.resources,
    assignments: course.assignments,
    totalReviews: course.total_reviews,
    youtubeDemo: course.youtube_demo,
    courseType: course.course_type,
    sectionCount: Number(course.section_count || 0),
    courseCount: Number(course.course_count || 0),
    category: course.category_id
      ? {
          id: course.category_id,
          title: course.category_title,
          slug: course.category_slug
        }
      : null,
    createdAt: course.created_at,
    updatedAt: course.updated_at
  };
}

function mapContentCard(item, type) {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    featureImage: item.feature_image,
    categoryId: item.category_id || null,
    keywords: item.keywords,
    content: item.content,
    publishedAt: item.posted_at || item.published_at || item.created_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    type
  };
}

function mapCourseReview(review) {
  return {
    id: review.id,
    courseId: review.course_id,
    courseTitle: review.course_title,
    courseSlug: review.course_slug,
    userId: review.user_id,
    userName: review.user_name,
    rating: review.rating,
    review: review.review,
    status: review.status,
    createdAt: review.created_at,
    updatedAt: review.updated_at,
    user_avatar: review.user_avatar,
    user_social_type: review.user_social_type,
    reviewerProfileUrl: review.user_linkedin_url,
    user_profile_url: review.user_linkedin_url,
    user: {
      avatar: review.user_avatar,
      socialType: review.user_social_type,
      profileUrl: review.user_linkedin_url
    }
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
          title: section.linked_section_title
        }
      : null,
    createdAt: section.created_at,
    updatedAt: section.updated_at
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
  const limit = Number(query.limit || 12);

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

function normalizeSeoPath(inputPath) {
  const trimmed = String(inputPath || '').trim();

  if (!trimmed) {
    return [];
  }

  const values = new Set([trimmed]);

  try {
    const url = new URL(trimmed);
    values.add(url.pathname);
    values.add(url.pathname.replace(/\/+$/, '') || '/');
  } catch {
    const pathname = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    const normalizedPath = pathname.replace(/\/+$/, '') || '/';

    values.add(pathname);
    values.add(normalizedPath);
    values.add(`https://onlineitguru.com${normalizedPath}`);
    values.add(`https://www.onlineitguru.com${normalizedPath}`);
    values.add(`http://onlineitguru.com${normalizedPath}`);
    values.add(`http://www.onlineitguru.com${normalizedPath}`);
  }

  return Array.from(values);
}

function parseAttributes(tag) {
  const attributes = {};
  const pattern = /([a-zA-Z_:][a-zA-Z0-9_:\-.]*)\s*=\s*"([^"]*)"/g;
  let match = pattern.exec(tag);

  while (match) {
    attributes[match[1]] = match[2];
    match = pattern.exec(tag);
  }

  return attributes;
}

function parseSeoTagsHtml(tagsHtml = '') {
  const html = String(tagsHtml || '');
  const metaTags = [];
  const linkTags = [];
  const scripts = [];
  let title = null;

  html.replace(/<title>([\s\S]*?)<\/title>/gi, (_, value) => {
    title = value.trim();
    return _;
  });

  html.replace(/<meta\s+[^>]*>/gi, (tag) => {
    const attributes = parseAttributes(tag);
    metaTags.push(attributes);
    return tag;
  });

  html.replace(/<link\s+[^>]*>/gi, (tag) => {
    const attributes = parseAttributes(tag);
    linkTags.push(attributes);
    return tag;
  });

  html.replace(/<script\s+[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi, (_, value) => {
    const content = value.trim();
    if (content) {
      scripts.push(content);
    }
    return _;
  });

  return {
    title,
    metaTags,
    linkTags,
    jsonLd: scripts
  };
}

function coerceJsonLd(items = []) {
  return items
    .map((value) => {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    })
    .filter(Boolean);
}

function mapSeoSettings(settings) {
  return settings.reduce((accumulator, item) => {
    accumulator[item.key] = item.value;
    return accumulator;
  }, {});
}

function buildSeoMetadata({ page, pageMetaTags, parsedTags, images, settings }) {
  const metaMap = {};

  for (const item of parsedTags.metaTags || []) {
    const key = item.name || item.property;
    if (key && item.content !== undefined) {
      metaMap[key] = item.content;
    }
  }

  for (const item of pageMetaTags) {
    const key = item.name || item.property;
    if (key && item.content !== undefined) {
      metaMap[key] = item.content;
    }
  }

  const robotsIndex = String(page.robot_index || settings.robot_index || 'index').toLowerCase();
  const robotsFollow = String(page.robot_follow || settings.robot_follow || 'follow').toLowerCase();
  const title = page.title || parsedTags.title || settings.site_title || null;
  const description = page.description || metaMap.description || null;
  const canonical = page.canonical_url || parsedTags.linkTags.find((item) => item.rel === 'canonical')?.href || null;

  return {
    title,
    description,
    keywords: metaMap.keywords || null,
    canonicalUrl: canonical,
    robots: {
      index: robotsIndex === 'index',
      follow: robotsFollow === 'follow',
      raw: `${robotsIndex},${robotsFollow}`
    },
    alternates: {
      canonical
    },
    twitter: {
      title: metaMap['twitter:title'] || title,
      description: metaMap['twitter:description'] || description,
      site: metaMap['twitter:site'] || settings.twitter_username || null,
      creator: metaMap['twitter:creator'] || settings.twitter_username || null
    },
    verification: {
      google: metaMap['google-site-verification'] || null
    },
    openGraph: {
      title: metaMap['og:title'] || title,
      description: metaMap['og:description'] || description,
      url: metaMap['og:url'] || canonical || page.path,
      type: metaMap['og:type'] || null,
      images: images.map((item) => item.src).filter(Boolean)
    },
    jsonLd: coerceJsonLd(parsedTags.jsonLd),
    otherMeta: metaMap
  };
}

async function getHomePage() {
  const [globalOffer, masterPrograms, featuredCourses, latestPosts, latestTutorials, latestInterviewQuestions, activeTrainers] =
    await Promise.all([
      publicRepository.findActiveGlobalOffer(),
      publicRepository.findFeaturedMasterPrograms(4),
      publicRepository.findFeaturedCourses(4),
      publicRepository.findLatestPosts(4),
      publicRepository.findLatestTutorials(3),
      publicRepository.findLatestInterviewQuestions(3),
      trainerRepository.findActiveTrainers()
    ]);

  const mappedMasterPrograms = masterPrograms.map(mapCourseListItem).map(c => applyGlobalDiscount(c, globalOffer));
  const mappedFeaturedCourses = featuredCourses.map(mapCourseListItem).map(c => applyGlobalDiscount(c, globalOffer));

  return {
    globalOffer: globalOffer ? {
      id: globalOffer.id,
      discountPercentage: globalOffer.price,
      livePrice: globalOffer.live_price,
      liveDiscountPercentage: globalOffer.live_price,
      message: globalOffer.message,
      fromDate: globalOffer.from_date,
      toDate: globalOffer.to_date
    } : null,
    featuredMasterPrograms: mappedMasterPrograms,
    featuredCourses: mappedFeaturedCourses,
    featuredTrainers: activeTrainers,
    latestBlogs: latestPosts.map((item) => mapContentCard(item, 'blog')),
    latestTutorials: latestTutorials.map((item) => mapContentCard(item, 'tutorial')),
    latestInterviewQuestions: latestInterviewQuestions.map((item) =>
      mapContentCard(item, 'interview_question')
    )
  };
}

async function listCategories() {
  return publicRepository.findCategories();
}

async function getCategoryBySlug(slug) {
  return publicRepository.findCategoryBySlug(slug);
}

async function listCourses(query) {
  const { page, limit, offset } = getListInput(query);

  const [globalOffer, items, total] = await Promise.all([
    publicRepository.findActiveGlobalOffer(),
    publicRepository.findCourses({
      categorySlug: query.category,
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countCourses({
      categorySlug: query.category,
      search: query.search
    })
  ]);

  return {
    globalOffer: globalOffer ? {
      id: globalOffer.id,
      discountPercentage: globalOffer.price,
      livePrice: globalOffer.live_price,
      liveDiscountPercentage: globalOffer.live_price,
      message: globalOffer.message,
      fromDate: globalOffer.from_date,
      toDate: globalOffer.to_date
    } : null,
    items: items.map(mapCourseListItem).map(c => applyGlobalDiscount(c, globalOffer)),
    pagination: getPagination(page, limit, total)
  };
}

async function listMasterCourses(query) {
  const { page, limit, offset } = getListInput(query);

  const [globalOffer, items, total] = await Promise.all([
    publicRepository.findActiveGlobalOffer(),
    publicRepository.findMasterCourses({
      categorySlug: query.category,
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countMasterCourses({
      categorySlug: query.category,
      search: query.search
    })
  ]);

  return {
    globalOffer: globalOffer ? {
      id: globalOffer.id,
      discountPercentage: globalOffer.price,
      livePrice: globalOffer.live_price,
      liveDiscountPercentage: globalOffer.live_price,
      message: globalOffer.message,
      fromDate: globalOffer.from_date,
      toDate: globalOffer.to_date
    } : null,
    items: items.map(mapCourseListItem).map(c => applyGlobalDiscount(c, globalOffer)),
    pagination: getPagination(page, limit, total)
  };
}

async function listBlogs(query) {
  const { page, limit, offset } = getListInput(query);

  const [items, total] = await Promise.all([
    publicRepository.findPosts({
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countPosts({
      search: query.search
    })
  ]);

  return {
    items: items.map((item) => mapContentCard(item, 'blog')),
    pagination: getPagination(page, limit, total)
  };
}

async function listTutorials(query) {
  const { page, limit, offset } = getListInput(query);

  const [items, total] = await Promise.all([
    publicRepository.findTutorials({
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countTutorials({
      search: query.search
    })
  ]);

  return {
    items: items.map((item) => mapContentCard(item, 'tutorial')),
    pagination: getPagination(page, limit, total)
  };
}

async function listInterviewQuestions(query) {
  const { page, limit, offset } = getListInput(query);

  const [items, total] = await Promise.all([
    publicRepository.findInterviewQuestions({
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countInterviewQuestions({
      search: query.search
    })
  ]);

  return {
    items: items.map((item) => mapContentCard(item, 'interview_question')),
    pagination: getPagination(page, limit, total)
  };
}

async function listReviews(query) {
  const { page, limit, offset } = getListInput(query);

  const [items, total] = await Promise.all([
    publicRepository.findReviews({
      categorySlug: query.category,
      search: query.search,
      limit,
      offset
    }),
    publicRepository.countReviews({
      categorySlug: query.category,
      search: query.search
    })
  ]);

  return {
    items: items.map(mapCourseReview),
    pagination: getPagination(page, limit, total)
  };
}

async function listCourseSectionsByCourseId(courseId) {
  const items = await publicRepository.findCourseSections(courseId);
  return items.map(mapCourseSection);
}

async function getCourseBySlug(slug) {
  const course = await publicRepository.findCourseBySlug(slug);

  if (!course) {
    throw new AppError(404, 'Course not found');
  }

  const [globalOffer, sections, reviews, offers] = await Promise.all([
    publicRepository.findActiveGlobalOffer(),
    publicRepository.findCourseSections(course.id),
    publicRepository.findCourseReviews(course.id),
    publicRepository.findCourseOffers(course.id)
  ]);

  const mappedReviews = reviews.map(r => ({
    id: r.id,
    courseId: r.course_id,
    userId: r.user_id,
    user_name: r.user_name,
    rating: r.rating,
    review: r.review,
    status: r.status,
    created_at: r.created_at,
    updated_at: r.updated_at,
    user_avatar: r.user_avatar,
    user_social_type: r.user_social_type,
    reviewerProfileUrl: r.user_linkedin_url,
    user_profile_url: r.user_linkedin_url,
    user: {
      avatar: r.user_avatar,
      socialType: r.user_social_type,
      profileUrl: r.user_linkedin_url
    }
  }));

  const mappedCourse = mapCourseListItem({
    ...course,
    category_id: course.category_id,
    category_title: course.category_title,
    category_slug: course.category_slug,
    section_count: sections.length
  });

  const discountedCourse = applyGlobalDiscount(mappedCourse, globalOffer);

  return {
    ...discountedCourse,
    extraUrls: course.extra_urls,
    syllabus: course.syllabus,
    extraUrlTitle: course.extra_url_title,
    sections,
    reviews: mappedReviews,
    offers,
    globalOffer: globalOffer ? {
      id: globalOffer.id,
      discountPercentage: globalOffer.price,
      livePrice: globalOffer.live_price,
      liveDiscountPercentage: globalOffer.live_price,
      message: globalOffer.message,
      fromDate: globalOffer.from_date,
      toDate: globalOffer.to_date
    } : null
  };
}

async function getCourseReviews(slug) {
  const course = await publicRepository.findCourseBySlug(slug);

  if (!course) {
    throw new AppError(404, 'Course not found');
  }

  const reviews = await publicRepository.findCourseReviews(course.id);
  return reviews.map(r => ({
    id: r.id,
    courseId: r.course_id,
    userId: r.user_id,
    user_name: r.user_name,
    rating: r.rating,
    review: r.review,
    status: r.status,
    created_at: r.created_at,
    updated_at: r.updated_at,
    user_avatar: r.user_avatar,
    user_social_type: r.user_social_type,
    reviewerProfileUrl: r.user_linkedin_url,
    user_profile_url: r.user_linkedin_url,
    user: {
      avatar: r.user_avatar,
      socialType: r.user_social_type,
      profileUrl: r.user_linkedin_url
    }
  }));
}

async function getPageBySlug(slug) {
  const page = await publicRepository.findPageBySlug(slug);

  if (!page) {
    throw new AppError(404, 'Page not found');
  }

  return page;
}

async function listPages() {
  return publicRepository.findPages();
}

async function getSeoData(query) {
  if (!query.path && !(query.object && query.objectId)) {
    throw new AppError(400, 'Provide path or object and objectId to fetch SEO data');
  }

  let page = null;

  if (query.path) {
    page = await publicRepository.findSeoPageByPathCandidates(normalizeSeoPath(query.path));
  }

  if (!page && query.object && query.objectId) {
    page = await publicRepository.findSeoPageByObject({
      object: query.object,
      objectId: query.objectId
    });
  }

  if (!page) {
    throw new AppError(404, 'SEO page not found');
  }

  const [pageMetaTags, linkTags, images, settings] = await Promise.all([
    publicRepository.findSeoPageMetaTags(page.id),
    publicRepository.findSeoLinkTags(page.id),
    publicRepository.findSeoPageImages(page.id),
    publicRepository.findSeoSettings()
  ]);

  const parsedTags = parseSeoTagsHtml(page.tags);

  return {
    page: {
      id: page.id,
      path: page.path,
      object: page.object,
      objectId: page.object_id,
      title: page.title,
      description: page.description,
      canonicalUrl: page.canonical_url,
      robotIndex: page.robot_index,
      robotFollow: page.robot_follow,
      changeFrequency: page.change_frequency,
      priority: page.priority,
      schema: page.schema,
      focusKeyword: page.focus_keyword,
      tagsHtml: page.tags,
      createdAt: page.created_at,
      updatedAt: page.updated_at
    },
    metaTags: pageMetaTags.map((item) => ({
      id: item.id,
      seoMetaTagId: item.seo_meta_tag_id,
      name: item.name,
      property: item.property,
      group: item.group,
      inputType: item.input_type,
      visibility: item.visibility,
      content: item.content
    })),
    linkTags: linkTags.map((item) => ({
      id: item.id,
      rel: item.rel,
      href: item.href,
      status: item.status
    })),
    images: images.map((item) => ({
      id: item.id,
      src: item.src,
      title: item.title,
      caption: item.caption,
      location: item.location
    })),
    settings: mapSeoSettings(settings),
    parsedTags,
    metadata: buildSeoMetadata({
      page,
      pageMetaTags,
      parsedTags,
      images,
      settings: mapSeoSettings(settings)
    })
  };
}

async function createLead(payload) {
  return publicRepository.createLead(payload);
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEnquiryEmail(payload) {
  const custom = payload.customValues && typeof payload.customValues === 'object' ? payload.customValues : {};
  const exploredCourses = Array.isArray(custom.exploredCourses) && custom.exploredCourses.length
    ? custom.exploredCourses.join(', ')
    : null;
  const pageContext = custom.currentPagePath
    ? `${custom.currentPageTitle ? `${custom.currentPageTitle} ` : ''}(${custom.currentPagePath})`
    : null;

  const rows = [
    ['Name', payload.name],
    ['Email', payload.email],
    ['Country', payload.country || '-'],
    ['Country Code', payload.countryCode || '-'],
    ['Phone', payload.phone],
    ['Company', payload.companyName || '-'],
    ['Course', payload.course || '-'],
    ['Self Paced', payload.selfPaced === undefined ? '-' : (payload.selfPaced ? 'Yes' : 'No')],
    ['Live Price', payload.livePrice === undefined || payload.livePrice === null ? '-' : payload.livePrice],
    ['Current Page', pageContext || '-'],
    ['Explored Courses', exploredCourses || '-'],
    ['Message', payload.message || '-'],
    ['Source', payload.source || 'free_trial_modal']
  ];

  const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
  const htmlRows = rows
    .map(
      ([label, value]) =>
        `<tr><td style="padding:8px 12px;font-weight:600;border:1px solid #ddd;">${escapeHtml(label)}</td><td style="padding:8px 12px;border:1px solid #ddd;">${escapeHtml(value)}</td></tr>`
    )
    .join('');

  return {
    text,
    html: `<h2>New Enquiry Request</h2><table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px;">${htmlRows}</table>`
  };
}

async function createEnquiry(payload) {
  const incomingCustom =
    payload.customValues && typeof payload.customValues === 'object' ? payload.customValues : {};

  const lead = await publicRepository.createLead({
    person: payload.name,
    email: payload.email,
    phone: payload.countryCode ? `${payload.countryCode} ${payload.phone}` : payload.phone,
    title: 'Free Trial Enquiry',
    organization: payload.companyName || null,
    website: payload.source || null,
    course: payload.course || null,
    selfPaced: payload.selfPaced,
    livePrice: payload.livePrice,
    message: JSON.stringify({
      ...incomingCustom,
      message: payload.message || null,
      country: payload.country || null,
      countryCode: payload.countryCode || null,
      course: payload.course || null,
      selfPaced: payload.selfPaced === undefined ? null : payload.selfPaced,
      livePrice: payload.livePrice === undefined ? null : payload.livePrice,
      source: payload.source || 'free_trial_modal'
    })
  });
  const emailBody = buildEnquiryEmail(payload);

  await mailService.sendMail({
    to: env.ENQUIRY_TO_EMAIL,
    subject: `New enquiry request from ${payload.name}`,
    text: emailBody.text,
    html: emailBody.html,
    replyTo: payload.email
  });

  return {
    id: lead.id,
    sentTo: env.ENQUIRY_TO_EMAIL
  };
}

async function createReview(userId, userName, payload) {
  return publicRepository.createReview({
    courseId: payload.courseId,
    userId,
    userName: userName || payload.userName || 'Anonymous',
    rating: Number(payload.rating || 5),
    review: payload.review
  });
}

module.exports = {
  getHomePage,
  listCategories,
  getCategoryBySlug,
  listCourses,
  listMasterCourses,
  listBlogs,
  listTutorials,
  listInterviewQuestions,
  listReviews,
  listCourseSectionsByCourseId,
  getCourseBySlug,
  getCourseReviews,
  listPages,
  getPageBySlug,
  getSeoData,
  createLead,
  createEnquiry,
  createReview
};
