const { z } = require('zod');

const offerIdParamSchema = z.object({
  id: z.string().trim().min(1).max(255)
});

const offerListQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  courseId: z.string().trim().min(1).max(255).optional(),
  page: z.coerce.number().int().positive().max(1000).default(1),
  limit: z.coerce.number().int().positive().max(100).default(10)
});

const createOfferSchema = z.object({
  courseId: z.string().trim().min(1).max(255).nullable().optional(),
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
  price: z.coerce.number().min(0),
  livePrice: z.coerce.number().min(0).nullable().optional(),
  message: z.string().trim().max(5000).optional()
});

const updateOfferSchema = z
  .object({
    courseId: z.string().trim().min(1).max(255).nullable().optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional(),
    price: z.coerce.number().min(0).optional(),
    livePrice: z.coerce.number().min(0).nullable().optional(),
    message: z.string().trim().max(5000).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

module.exports = {
  offerIdParamSchema,
  offerListQuerySchema,
  createOfferSchema,
  updateOfferSchema
};
