import 'dotenv/config'
import { z } from 'zod'

const bool = (def: boolean) =>
  z.enum(['true', 'false']).default(def ? 'true' : 'false').transform((v) => v === 'true')
const int = (def: number) => z.coerce.number().int().default(def)

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: int(4000),
  LOG_LEVEL: z.string().default('info'),
  FRONTEND_URL: z.string().url().default('http://localhost:8443'),
  CORS_ALLOWED_ORIGINS: z.string().default('http://localhost:8443,http://localhost:5173'),
  TRUST_PROXY: bool(false),

  SUPABASE_URL: z.string().url(),
  SUPABASE_ANON_KEY: z.string().min(10),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),

  COOKIE_SECURE: bool(false),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_DOMAIN: z.string().optional(),
  REFRESH_COOKIE_TTL_DAYS: int(30),

  RATE_LIMIT_WINDOW_SECONDS: int(60),
  RATE_LIMIT_MAX_REQUESTS: int(120),
  AUTH_RATE_LIMIT_MAX: int(10),

  SIGNED_URL_TTL_SECONDS: int(300),
  MAX_CV_SIZE_MB: int(5),
  MAX_IMAGE_SIZE_MB: int(2),
  MAX_RESUMES_PER_CANDIDATE: int(5),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: int(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().default('Hirina <no-reply@hirina.dz>'),

  JOB_DEFAULT_VALIDITY_DAYS: int(30),
  JOB_MAX_VALIDITY_DAYS: int(90),
  REQUIRE_COMPANY_VERIFICATION_TO_PUBLISH: bool(true),
  MAX_ACTIVE_JOBS_PER_COMPANY: int(50),
  RECRUITER_CAN_PUBLISH: bool(true),
  ENABLE_JOB_EXPIRY_WORKER: bool(true),
  INVITATION_TTL_HOURS: int(168),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid environment configuration:')
  for (const issue of parsed.error.issues) console.error(` - ${issue.path.join('.')}: ${issue.message}`)
  process.exit(1)
}

export const env = {
  ...parsed.data,
  COOKIE_DOMAIN: parsed.data.COOKIE_DOMAIN || undefined,
  SMTP_HOST: parsed.data.SMTP_HOST || undefined,
  corsOrigins: parsed.data.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  isProd: parsed.data.NODE_ENV === 'production',
}
