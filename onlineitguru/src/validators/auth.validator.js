const { z } = require('zod');

const loginSchema = z.object({
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72)
});

const linkedinLoginSchema = z.object({
  code: z.string().trim().min(1),
  state: z.string().trim().optional()
});

const linkedinProfileLoginSchema = z.object({
  sub: z.string().trim().min(1).optional(),
  id: z.string().trim().min(1).optional(),
  socialId: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).max(255).optional(),
  firstName: z.string().trim().max(255).optional(),
  lastName: z.string().trim().max(255).optional(),
  given_name: z.string().trim().max(255).optional(),
  family_name: z.string().trim().max(255).optional(),
  email: z.string().trim().email().max(255).transform((value) => value.toLowerCase()),
  picture: z.string().trim().url().max(1000).optional(),
  emailVerified: z.coerce.boolean().optional(),
  email_verified: z.coerce.boolean().optional()
}).refine((value) => value.sub || value.id || value.socialId, {
  message: 'LinkedIn social id is required'
});

const linkedinCallbackQuerySchema = z
  .object({
    code: z.string().trim().min(1).optional(),
    state: z.string().trim().optional(),
    error: z.string().trim().optional(),
    error_description: z.string().trim().optional()
  })
  .refine((value) => value.code || value.error, {
    message: 'LinkedIn code or error is required'
  });

const registerSchema = z.object({
  name: z.string().trim().min(1).max(255),
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
  clickid: z.string().trim().optional(),
  trackingData: z.record(z.string()).optional()
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(255).optional(),
    linkedinUrl: z.string().trim().url().max(500).nullable().or(z.literal('')).optional()
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field is required'
  });

const googleLoginSchema = z.object({
  code: z.string().trim().min(1),
  state: z.string().trim().optional()
});

const googleCallbackQuerySchema = z
  .object({
    code: z.string().trim().min(1).optional(),
    state: z.string().trim().optional(),
    error: z.string().trim().optional()
  })
  .refine((value) => value.code || value.error, {
    message: 'Google code or error is required'
  });

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase())
});

const verifyResetOtpSchema = z.object({
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
  otp: z.string().trim().min(4).max(10)
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email().max(190).transform((value) => value.toLowerCase()),
  otp: z.string().trim().min(4).max(10),
  newPassword: z.string().min(8).max(72)
});

module.exports = {
  loginSchema,
  registerSchema,
  linkedinLoginSchema,
  linkedinProfileLoginSchema,
  linkedinCallbackQuerySchema,
  updateProfileSchema,
  googleLoginSchema,
  googleCallbackQuerySchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  resetPasswordSchema
};

