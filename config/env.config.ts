/**
 * Environment variables
 * =====================
 *
 * Declares every environment variable the API reads, with its type and default.
 * They are validated once, when the application starts: a missing or invalid
 * value stops the API immediately with a clear message, instead of failing
 * later in production.
 *
 * The values themselves live in .env (locally) or in your hosting platform.
 * Read them through `env`, never through process.env directly:
 *
 *   import { env } from '../config/env.config';
 *   env.DATABASE_URL
 *
 * Adding a variable: declare it in the schema below, then set it in compose.yaml.
 */

import { z } from 'zod';

/** Default secrets shipped in compose.yaml: accepted in development, refused in production. */
const PLACEHOLDER_SECRET = /ChangeMe|ChangeThis/i;

/** "a, b,c" -> ["a", "b", "c"]. An empty value counts as not set. */
const commaSeparatedList = z.string().transform((value) => {
  const items = value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return items.length > 0 ? items : undefined;
});

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    /** Overrides http.defaultPort from config/app.config.ts. */
    PORT: z.coerce.number().int().min(1).max(65535).optional(),

    /** Overrides cors.origins from config/app.config.ts (comma-separated). */
    CORS_ORIGINS: commaSeparatedList.optional(),

    /** PostgreSQL connection string. Make it required once your app uses the database. */
    DATABASE_URL: z.string().url().optional(),

    REDIS_URL: z.string().url().optional(),
    MAILER_URL: z.string().optional(),

    /** Mercure hub: internal URL to publish, public URL for browsers. See docs/mercure.md. */
    MERCURE_URL: z.string().url().optional(),
    MERCURE_PUBLIC_URL: z.string().url().optional(),
    MERCURE_ISSUER: z.string().optional(),
    MERCURE_JWT_SECRET: z.string().min(32, 'must be at least 32 characters (256 bits)').optional(),
  })
  .superRefine((values, context) => {
    if (values.NODE_ENV !== 'production') {
      return;
    }

    for (const key of ['DATABASE_URL', 'MERCURE_JWT_SECRET'] as const) {
      const value = values[key];
      if (value && PLACEHOLDER_SECRET.test(value)) {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: 'still uses the default placeholder secret, set a real value',
        });
      }
    }
  });

export type Env = z.infer<typeof envSchema>;

/** Validates a set of variables. Throws a readable error listing every problem at once. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');

    throw new Error(
      `Invalid environment variables:\n${problems}\n\nCheck your .env file or compose.yaml.`,
    );
  }

  return result.data;
}

/** Validated environment, parsed once when this file is first imported. */
export const env: Env = parseEnv(process.env);
