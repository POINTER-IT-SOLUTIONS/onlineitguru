const adminSeoRepository = require('../repositories/admin-seo.repository');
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

function mapSeoPageMetaTag(item) {
  return {
    id: item.id,
    seoPageId: item.seo_page_id,
    seoMetaTagId: item.seo_meta_tag_id,
    content: item.content,
    metaTag: item.seo_meta_tag_id
      ? {
          id: item.seo_meta_tag_id,
          name: item.name,
          property: item.property,
          status: item.status,
          group: item.group,
          inputType: item.input_type,
          defaultValue: item.default_value,
          inputPlaceholder: item.input_placeholder,
          inputLabel: item.input_label,
          inputInfo: item.input_info,
          visibility: item.visibility
        }
      : null,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

function mapSeoLinkTag(item) {
  return {
    id: item.id,
    pageId: item.page_id,
    rel: item.rel,
    href: item.href,
    status: item.status,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

function mapSeoImage(item) {
  return {
    id: item.id,
    pageId: item.page_id,
    src: item.src,
    title: item.title,
    caption: item.caption,
    location: item.location,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function mapSeoPage(item) {
  const [metaTags, linkTags, images] = await Promise.all([
    adminSeoRepository.findSeoPageMetaTags(item.id),
    adminSeoRepository.findSeoLinkTags(item.id),
    adminSeoRepository.findSeoPageImages(item.id)
  ]);

  return {
    id: item.id,
    path: item.path,
    object: item.object,
    objectId: item.object_id,
    robotIndex: item.robot_index,
    robotFollow: item.robot_follow,
    canonicalUrl: item.canonical_url,
    title: item.title,
    titleSource: item.title_source,
    description: item.description,
    descriptionSource: item.description_source,
    changeFrequency: item.change_frequency,
    priority: item.priority,
    schema: item.schema,
    focusKeyword: item.focus_keyword,
    tagsHtml: item.tags,
    metaTags: metaTags.map(mapSeoPageMetaTag),
    linkTags: linkTags.map(mapSeoLinkTag),
    images: images.map(mapSeoImage),
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

function mapSeoSetting(item) {
  return {
    id: item.id,
    label: item.label,
    key: item.key,
    value: item.value,
    description: item.description,
    status: item.status,
    group: item.group,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

function mapSeoMetaTag(item) {
  return {
    id: item.id,
    name: item.name,
    property: item.property,
    status: item.status,
    group: item.group,
    inputType: item.input_type,
    defaultValue: item.default_value,
    inputPlaceholder: item.input_placeholder,
    inputLabel: item.input_label,
    inputInfo: item.input_info,
    visibility: item.visibility,
    createdAt: item.created_at,
    updatedAt: item.updated_at
  };
}

async function listSeoPages(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminSeoRepository.listSeoPages({ search: query.search, limit, offset }),
    adminSeoRepository.countSeoPages({ search: query.search })
  ]);

  return {
    items: await Promise.all(items.map(mapSeoPage)),
    pagination: getPagination(page, limit, total)
  };
}

async function getSeoPageById(id) {
  const item = await adminSeoRepository.findSeoPageById(id);
  if (!item) throw new AppError(404, 'SEO page not found');
  return mapSeoPage(item);
}

async function createSeoPage(payload) {
  const item = await adminSeoRepository.createSeoPage(payload);
  return getSeoPageById(item.id);
}

async function updateSeoPage(id, payload) {
  const existing = await adminSeoRepository.findSeoPageById(id);
  if (!existing) throw new AppError(404, 'SEO page not found');
  await adminSeoRepository.updateSeoPage(id, payload);
  return getSeoPageById(id);
}

async function deleteSeoPage(id) {
  const deleted = await adminSeoRepository.removeSeoPage(id);
  if (!deleted) throw new AppError(404, 'SEO page not found');
  return { deleted: true };
}

async function listSeoSettings(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminSeoRepository.listSeoSettings({ search: query.search, limit, offset }),
    adminSeoRepository.countSeoSettings({ search: query.search })
  ]);
  return {
    items: items.map(mapSeoSetting),
    pagination: getPagination(page, limit, total)
  };
}

async function getSeoSettingById(id) {
  const item = await adminSeoRepository.findSeoSettingById(id);
  if (!item) throw new AppError(404, 'SEO setting not found');
  return mapSeoSetting(item);
}

async function createSeoSetting(payload) {
  const item = await adminSeoRepository.createSeoSetting(payload);
  return mapSeoSetting(item);
}

async function updateSeoSetting(id, payload) {
  const existing = await adminSeoRepository.findSeoSettingById(id);
  if (!existing) throw new AppError(404, 'SEO setting not found');
  const item = await adminSeoRepository.updateSeoSetting(id, payload);
  return mapSeoSetting(item);
}

async function deleteSeoSetting(id) {
  const deleted = await adminSeoRepository.removeSeoSetting(id);
  if (!deleted) throw new AppError(404, 'SEO setting not found');
  return { deleted: true };
}

async function listSeoMetaTags(query) {
  const { page, limit, offset } = getListInput(query);
  const [items, total] = await Promise.all([
    adminSeoRepository.listSeoMetaTags({ search: query.search, limit, offset }),
    adminSeoRepository.countSeoMetaTags({ search: query.search })
  ]);
  return {
    items: items.map(mapSeoMetaTag),
    pagination: getPagination(page, limit, total)
  };
}

async function getSeoMetaTagById(id) {
  const item = await adminSeoRepository.findSeoMetaTagById(id);
  if (!item) throw new AppError(404, 'SEO meta tag not found');
  return mapSeoMetaTag(item);
}

async function createSeoMetaTag(payload) {
  const item = await adminSeoRepository.createSeoMetaTag(payload);
  return mapSeoMetaTag(item);
}

async function updateSeoMetaTag(id, payload) {
  const existing = await adminSeoRepository.findSeoMetaTagById(id);
  if (!existing) throw new AppError(404, 'SEO meta tag not found');
  const item = await adminSeoRepository.updateSeoMetaTag(id, payload);
  return mapSeoMetaTag(item);
}

async function deleteSeoMetaTag(id) {
  const deleted = await adminSeoRepository.removeSeoMetaTag(id);
  if (!deleted) throw new AppError(404, 'SEO meta tag not found');
  return { deleted: true };
}

module.exports = {
  listSeoPages,
  getSeoPageById,
  createSeoPage,
  updateSeoPage,
  deleteSeoPage,
  listSeoSettings,
  getSeoSettingById,
  createSeoSetting,
  updateSeoSetting,
  deleteSeoSetting,
  listSeoMetaTags,
  getSeoMetaTagById,
  createSeoMetaTag,
  updateSeoMetaTag,
  deleteSeoMetaTag
};
