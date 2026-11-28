const { z } = require('zod');

const adminContentTypeSchema = z.enum(['posts', 'tutorials', 'interview-questions', 'pages']);

const adminContentTypeParamSchema = z.object({
  type: adminContentTypeSchema
});

const adminContentIdParamSchema = z.object({
  type: adminContentTypeSchema,
  id: z.string().trim().min(1).max(255)
});

const adminContentListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const adminContentCreateSchema = z.object({
  title: z.string().trim().min(2).max(255),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(255)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase words separated by hyphens')
    .optional(),
  featureImage: z.string().trim().max(2000).optional(),
  categoryId: z.string().trim().max(255).optional(),
  keywords: z.string().trim().max(1000).optional(),
  content: z.string().trim().min(1),
  publishedAt: z.string().trim().max(255).optional()
});

const adminContentUpdateSchema = z
  .object({
    title: z.string().trim().min(2).max(255).optional(),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(255)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug must be lowercase words separated by hyphens')
      .optional(),
    featureImage: z.string().trim().max(2000).optional(),
    categoryId: z.string().trim().max(255).optional(),
    keywords: z.string().trim().max(1000).optional(),
    content: z.string().trim().min(1).optional(),
    publishedAt: z.string().trim().max(255).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

module.exports = {
  adminContentTypeParamSchema,
  adminContentIdParamSchema,
  adminContentListQuerySchema,
  adminContentCreateSchema,
  adminContentUpdateSchema
};
