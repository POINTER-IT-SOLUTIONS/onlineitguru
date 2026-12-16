const { z } = require('zod');

const courseListQuerySchema = z.object({
  category: z.string().trim().min(1).optional(),
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(12)
});

const contentListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(12)
});

const courseSlugParamSchema = z.object({
  slug: z.string().trim().min(1).max(255)
});

const pageSlugParamSchema = z.object({
  slug: z.string().trim().min(1).max(255)
});

const courseSectionsQuerySchema = z.object({
  courseId: z.string().trim().min(1).max(255)
});

const seoQuerySchema = z
  .object({
    path: z.string().trim().min(1).max(2048).optional(),
    object: z.string().trim().min(1).max(255).optional(),
    objectId: z.string().trim().min(1).max(255).optional()
  })
  .refine((value) => value.path || (value.object && value.objectId), {
    message: 'Provide path or object and objectId'
  });

const leadSchema = z.object({
  person: z.string().trim().min(2).max(255),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().max(255).optional(),
  title: z.string().trim().max(255).optional(),
  organization: z.string().trim().max(255).optional(),
  website: z.string().trim().max(255).optional(),
  message: z.string().trim().max(5000).optional()
});

const safeBoolean = z.union([
  z.boolean(),
  z.enum(['true', 'false', '1', '0']).transform((value) => value === 'true' || value === '1')
]);

const enquirySchema = z.object({
  name: z.string().trim().min(2).max(255),
  email: z.string().trim().email().max(255),
  country: z.string().trim().max(100).optional(),
  countryCode: z.string().trim().max(10).optional(),
  phone: z.string().trim().min(5).max(30),
  companyName: z.string().trim().max(255).optional(),
  course: z.string().trim().max(255).optional(),
  selfPaced: safeBoolean.optional(),
  livePrice: z.coerce.number().min(0).optional(),
  message: z.string().trim().max(5000).optional(),
  source: z.string().trim().max(255).default('free_trial_modal'),
  customValues: z.record(z.unknown()).optional()
});

const chatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().trim().min(1).max(2000)
});

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  history: z.array(chatMessageSchema).max(20).optional().default([]),
  courseSlug: z.string().trim().max(255).optional(),
  courseTitle: z.string().trim().max(255).optional(),
  resourceTitle: z.string().trim().max(255).optional(),
  resourceType: z.string().trim().max(60).optional(),
  pagePath: z.string().trim().max(500).optional(),
  sessionId: z.string().trim().max(120).optional(),
  visitorName: z.string().trim().max(255).optional(),
  visitorEmail: z.string().trim().max(255).optional(),
  visitorPhone: z.string().trim().max(50).optional()
});

const chatOpenSchema = z.object({
  sessionId: z.string().trim().min(3).max(120),
  pagePath: z.string().trim().max(500).optional(),
  courseSlug: z.string().trim().max(255).optional(),
  courseTitle: z.string().trim().max(255).optional(),
  visitorName: z.string().trim().max(255).optional(),
  visitorEmail: z.string().trim().max(255).optional(),
  visitorPhone: z.string().trim().max(50).optional()
});

const chatVisitorSessionParamSchema = z.object({
  sessionId: z.string().trim().min(3).max(120)
});

const chatMessagesQuerySchema = z.object({
  after: z.coerce.number().int().min(0).optional().default(0)
});

module.exports = {
  courseListQuerySchema,
  contentListQuerySchema,
  courseSlugParamSchema,
  courseSectionsQuerySchema,
  seoQuerySchema,
  pageSlugParamSchema,
  leadSchema,
  enquirySchema,
  chatSchema,
  chatOpenSchema,
  chatVisitorSessionParamSchema,
  chatMessagesQuerySchema
};
