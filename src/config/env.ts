/**
 * Environment variable validation using zod-style manual validation.
 * NOTE: zod is not in package.json, so this uses manual validation that
 * produces the same clear error messages.
 */

export interface Env {
  NODE_ENV: 'development' | 'staging' | 'production';
  DATABASE_URL: string;
  JWT_SECRET: string;
  GOOGLE_PROJECT_ID: string;
  GOOGLE_LOCATION: string;
  GOOGLE_APPLICATION_CREDENTIALS?: string;
  GCS_BUCKET_NAME?: string;
  GCS_BUCKET_PREVIEWS?: string;
  GCS_BUCKET_FINALS?: string;
  NEXT_PUBLIC_APP_URL?: string;
  ADMIN_EMAILS: string[];
  LOG_LEVEL: string;
  SKIP_CREDIT_CHECK: boolean;
  NANOBANAN_API_KEY?: string;
  // LOCAL_MODE: iki MacBook'ta ortak veri/depolama ile lokal üretim modu.
  // Açıkken auth bypass + kredi bypass + in-process worker (Cloud Tasks yerine).
  LOCAL_MODE: boolean;
}

function validateEnv(): Env {
  const missing: string[] = [];
  const invalid: string[] = [];
  function required(name: string): string {
    const val = process.env[name];
    if (!val) {
      missing.push(name);
      return '';
    }
    return val;
  }
  function optional(name: string): string | undefined {
    return process.env[name] || undefined;
  }
  const nodeEnvRaw = process.env.NODE_ENV ?? 'development';
  const validNodeEnvs = ['development', 'staging', 'production'];
  if (!validNodeEnvs.includes(nodeEnvRaw)) {
    invalid.push(`NODE_ENV must be one of: ${validNodeEnvs.join(', ')} (got: ${nodeEnvRaw})`);
  }
  const NODE_ENV = nodeEnvRaw as Env['NODE_ENV'];
  const DATABASE_URL = required('DATABASE_URL');
  const JWT_SECRET_RAW = required('JWT_SECRET');
  if (JWT_SECRET_RAW && JWT_SECRET_RAW.length < 32) {
    invalid.push(`JWT_SECRET must be at least 32 characters (got ${JWT_SECRET_RAW.length})`);
  }
  const logLevelRaw = process.env.LOG_LEVEL ?? 'info';
  const validLogLevels = ['debug', 'info', 'warn', 'error'];
  if (!validLogLevels.includes(logLevelRaw)) {
    invalid.push(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')} (got: ${logLevelRaw})`);
  }
  if (missing.length > 0 || invalid.length > 0) {
    const lines = ['[env] Environment validation failed:'];
    if (missing.length > 0) {
      lines.push(`  Missing required variables: ${missing.join(', ')}`);
    }
    if (invalid.length > 0) {
      lines.push(`  Invalid values:`);
      invalid.forEach((msg) => lines.push(`    - ${msg}`));
    }
    throw new Error(lines.join('\n'));
  }
  const ADMIN_EMAILS_RAW = process.env.ADMIN_EMAILS ?? '';
  const ADMIN_EMAILS = ADMIN_EMAILS_RAW
    ? ADMIN_EMAILS_RAW.split(',').map((e) => e.trim()).filter(Boolean)
    : [];
  return {
    NODE_ENV,
    DATABASE_URL,
    JWT_SECRET: JWT_SECRET_RAW,
    GOOGLE_PROJECT_ID: process.env.GOOGLE_PROJECT_ID ?? 'pixmarj',
    GOOGLE_LOCATION: process.env.GOOGLE_LOCATION ?? 'us-central1',
    GOOGLE_APPLICATION_CREDENTIALS: optional('GOOGLE_APPLICATION_CREDENTIALS'),
    GCS_BUCKET_NAME: optional('GCS_BUCKET_NAME'),
    GCS_BUCKET_PREVIEWS: optional('GCS_BUCKET_PREVIEWS'),
    GCS_BUCKET_FINALS: optional('GCS_BUCKET_FINALS'),
    NEXT_PUBLIC_APP_URL: optional('NEXT_PUBLIC_APP_URL'),
    ADMIN_EMAILS,
    LOG_LEVEL: logLevelRaw,
    SKIP_CREDIT_CHECK: process.env.SKIP_CREDIT_CHECK === 'true',
    NANOBANAN_API_KEY: optional('NANOBANAN_API_KEY'),
    LOCAL_MODE: process.env.LOCAL_MODE === 'true',
  };
}

// Lazy singleton — validated once on first access
let _env: Env | null = null;
export function getEnv(): Env {
  if (!_env) {
    _env = validateEnv();
  }
  return _env;
}

// Convenience re-export for direct destructuring
export const env: Env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return getEnv()[prop as keyof Env];
  },
});
