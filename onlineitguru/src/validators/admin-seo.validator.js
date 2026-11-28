const { z } = require('zod');

const listQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const idParamSchema = z.object({
  id: z.coerce.number().int().positive()
});

const seoPageMetaTagSchema = z.object({
  seoMetaTagId: z.coerce.number().int().positive().optional(),
  metaTagId: z.coerce.number().int().positive().optional(),
  id: z.coerce.number().int().positive().optional(),
  content: z.string().nullable().optional()
}).refine((value) => value.seoMetaTagId || value.metaTagId || value.id, {
  message: 'seoMetaTagId is required'
});

const seoLinkTagSchema = z.object({
  rel: z.string().trim().max(100).nullable().optional(),
  href: z.string().trim().max(255).nullable().optional(),
  status: z.string().trim().max(255).optional()
});

const seoImageSchema = z.object({
  src: z.string().trim().max(255).nullable().optional(),
  title: z.string().trim().max(100).nullable().optional(),
  caption: z.string().trim().max(100).nullable().optional(),
  location: z.string().trim().max(100).nullable().optional()
});

const seoPageCreateSchema = z.object({
  path: z.string().trim().min(1).max(255),
  object: z.string().trim().max(80).nullable().optional(),
  objectId: z.string().trim().max(80).nullable().optional(),
  robotIndex: z.string().trim().max(50).optional(),
  robotFollow: z.string().trim().max(50).optional(),
  canonicalUrl: z.string().trim().max(255).nullable().optional(),
  title: z.string().trim().max(100).nullable().optional(),
  titleSource: z.string().trim().max(100).nullable().optional(),
  description: z.string().trim().max(180).nullable().optional(),
  descriptionSource: z.string().trim().max(180).nullable().optional(),
  changeFrequency: z.string().trim().max(20).optional(),
  priority: z.coerce.number().min(0).max(1).optional(),
  schema: z.string().nullable().optional(),
  focusKeyword: z.string().trim().max(255).nullable().optional(),
  tagsHtml: z.string().nullable().optional(),
  tags: z.string().nullable().optional(),
  metaTags: z.array(seoPageMetaTagSchema).optional(),
  linkTags: z.array(seoLinkTagSchema).optional(),
  images: z.array(seoImageSchema).optional()
});

const seoPageUpdateSchema = seoPageCreateSchema.partial();

const seoSettingCreateSchema = z.object({
  label: z.string().trim().max(255).nullable().optional(),
  key: z.string().trim().min(1).max(100),
  value: z.string().trim().max(255).nullable().optional(),
  description: z.string().trim().max(255).nullable().optional(),
  status: z.string().trim().max(255).optional(),
  group: z.string().trim().max(255).nullable().optional()
});

const seoSettingUpdateSchema = seoSettingCreateSchema.partial();

const seoMetaTagCreateSchema = z.object({
  name: z.string().trim().max(50).nullable().optional(),
  property: z.string().trim().max(100).nullable().optional(),
  status: z.string().trim().max(50).optional(),
  group: z.string().trim().max(50).nullable().optional(),
  inputType: z.string().trim().max(50).optional(),
  defaultValue: z.string().trim().max(255).nullable().optional(),
  inputPlaceholder: z.string().trim().max(255).nullable().optional(),
  inputLabel: z.string().trim().max(255).nullable().optional(),
  inputInfo: z.string().trim().max(255).nullable().optional(),
  visibility: z.string().trim().max(50).optional()
});

const seoMetaTagUpdateSchema = seoMetaTagCreateSchema.partial();

module.exports = {
  listQuerySchema,
  idParamSchema,
  seoPageCreateSchema,
  seoPageUpdateSchema,
  seoSettingCreateSchema,
  seoSettingUpdateSchema,
  seoMetaTagCreateSchema,
  seoMetaTagUpdateSchema
};
