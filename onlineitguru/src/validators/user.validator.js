const { z } = require('zod');

const roleSchema = z.enum(['admin', 'user', 'content_creator']);

const userIdParamSchema = z.object({
  id: z.string().uuid()
});

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  firstName: z.string().trim().min(1).max(255).optional(),
  lastName: z.string().trim().min(1).max(255).optional(),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
  phone: z.string().trim().max(255).optional(),
  status: z.string().trim().max(255).optional(),
  avatar: z
    .union([z.string().trim().url().max(500), z.literal('')])
    .optional()
    .transform((v) => (v ? v : undefined)),
  role: roleSchema.default('user')
});

const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    firstName: z.string().trim().min(1).max(255).optional(),
    lastName: z.string().trim().min(1).max(255).optional(),
    email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()).optional(),
    password: z.string().min(8).max(72).optional(),
    phone: z.string().trim().max(255).optional(),
    status: z.string().trim().max(255).optional(),
    avatar: z
      .union([z.string().trim().url().max(500), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' ? null : v)),
    role: roleSchema.optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

module.exports = {
  createUserSchema,
  updateUserSchema,
  userIdParamSchema
};
