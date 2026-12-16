const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  FRONTEND_URL: z.string().url().default('http://localhost:3001'),
  APP_NAME: z.string().min(1).default('onlineitguru-api'),
  MYSQL_HOST: z.string().min(1),
  MYSQL_PORT: z.coerce.number().int().positive().default(3306),
  MYSQL_USER: z.string().min(1),
  MYSQL_PASSWORD: z.string().default(''),
  MYSQL_DATABASE: z.string().min(1),
  MYSQL_CONNECTION_LIMIT: z.coerce.number().int().positive().default(10),
  MYSQL_SSL_CA: z.string().optional(),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().min(2).default('12h'),
  ICICI_PG_ENV: z.enum(['uat', 'production']).default('uat'),
  ICICI_PG_MERCHANT_ID: z.string().min(1),
  ICICI_PG_SECRET_KEY: z.string().min(1),
  ICICI_PG_AGGREGATOR_ID: z.string().min(1).optional(),
  ICICI_PG_INITIATE_SALE_URL: z.string().url(),
  ICICI_PG_COMMAND_URL: z.string().url(),
  ICICI_PG_RETURN_URL: z.string().url(),
  ICICI_PG_SUCCESS_URL: z.string().url().optional(),
  ICICI_PG_FAILURE_URL: z.string().url().optional(),
  ICICI_PG_CURRENCY_CODE: z.string().min(3).max(3).default('356'),
  ICICI_PG_PAY_TYPE: z.enum(['0', '1']).default('0'),
  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_REDIRECT_URI: z.string().url().optional(),
  LINKEDIN_AUTH_REDIRECT_URI: z.string().url().optional(),
  LINKEDIN_ACCESS_TOKEN: z.string().optional(),
  LINKEDIN_ORGANIZATION_URN: z.string().optional(),
  LINKEDIN_SCOPES: z.string().default('openid profile email'),
  LINKEDIN_AUTH_SCOPES: z.string().default('openid profile email'),
  LINKEDIN_API_VERSION: z.string().default('202506'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.preprocess((value) => (value === '' ? undefined : value), z.coerce.number().int().positive().optional()),
  SMTP_SECURE: z
    .preprocess((value) => {
      if (typeof value === 'string') {
        return value.toLowerCase() === 'true';
      }

      return value;
    }, z.boolean())
    .default(false),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM_EMAIL: z.string().email().optional(),
  ENQUIRY_TO_EMAIL: z.string().email().default('training@onlineitguru.com'),
  AWS_ACCESS_KEY_ID: z.string().min(1),
  AWS_SECRET_ACCESS_KEY: z.string().min(1),
  AWS_REGION: z.string().min(1).default('ap-south-1'),
  AWS_S3_BUCKET_NAME: z.string().min(1),
  APPNERVE_SECRET: z.string().optional().default('27f3e1b0-8598-4b6e-a576-b21298433819'),
  APPNERVE_POSTBACK_ID: z.string().optional().default('82394440'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.5-flash-lite'),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_MODEL: z.string().min(1).default('gpt-4o-mini'),
  CHAT_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(8),
  CHAT_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(3600000),
  CHAT_MAX_AI_TURNS_PER_SESSION: z.coerce.number().int().positive().default(5),
  CHAT_CACHE_TTL_MS: z.coerce.number().int().positive().default(1800000)
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const issues = parsedEnv.error.issues.map((issue) => {
    const path = issue.path.join('.');
    return `${path}: ${issue.message}`;
  });

  throw new Error(`Invalid environment configuration\n${issues.join('\n')}`);
}

const env = parsedEnv.data;

module.exports = { env };
