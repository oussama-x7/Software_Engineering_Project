// Default env so modules that import config can load in unit tests (api.test.ts overrides these).
Object.assign(process.env, {
  NODE_ENV: 'test',
  SUPABASE_URL: process.env.SUPABASE_URL ?? 'http://127.0.0.1:9',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? 'anon-key-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'service-key-service-key',
})
