/**
 * Application configuration
 * =========================
 *
 * The single place to tune how the API behaves. These values are committed and
 * reviewed like code, so every environment runs the same configuration.
 *
 * What does NOT belong here: secrets and values that differ per environment
 * (passwords, database URLs, the public domain...). Those live in `.env` and are
 * declared and validated in config/env.config.ts.
 *
 * Environment variables that can override a value below:
 *   PORT          -> http.defaultPort
 *   CORS_ORIGINS  -> cors.origins (comma-separated list)
 */

export interface AppConfig {
  /** Human-readable name, returned by the welcome endpoint, shown in logs and API docs. */
  readonly name: string;

  readonly http: {
    /**
     * Prefix added to every route: with "api", a controller on "users" answers
     * on /api/users. Use an empty string to serve routes at the root.
     * The /health route is never prefixed, so the Docker healthcheck keeps working.
     */
    readonly globalPrefix: string;

    /** Port used when the PORT environment variable is not set. */
    readonly defaultPort: number;

    /**
     * Express "trust proxy" setting. The API sits behind exactly one proxy
     * (Caddy), so 1 makes `req.ip` the real client IP instead of Caddy's.
     * Set to false if the API is ever exposed directly.
     */
    readonly trustProxy: boolean | number;
  };

  readonly cors: {
    /**
     * Browser origins allowed to call the API, e.g. ['https://app.example.com'].
     * Empty list = CORS disabled (same-origin requests only).
     */
    readonly origins: readonly string[];

    /** Allow cookies and Authorization headers on cross-origin requests. */
    readonly credentials: boolean;
  };

  readonly security: {
    /**
     * Security HTTP headers set by Helmet (X-Frame-Options, Content-Security-Policy...).
     * The Content-Security-Policy is relaxed only while the API docs are served,
     * because Swagger UI needs inline scripts.
     */
    readonly helmet: boolean;

    /**
     * Rate limiting, per client IP: at most `limit` requests every `ttlSeconds`.
     * Excess requests get HTTP 429. Tighten it on sensitive routes with
     * @Throttle({ default: { limit: 5, ttl: 60_000 } }), skip it with @SkipThrottle().
     * Counters live in memory: with several API instances, use a shared storage (docs/options.md).
     */
    readonly rateLimit: {
      readonly enabled: boolean;
      readonly ttlSeconds: number;
      readonly limit: number;
    };
  };

  readonly docs: {
    /** Serve interactive API docs (Swagger UI) at /<prefix>/<path>, e.g. /api/docs. */
    readonly enabled: boolean;

    /**
     * Also serve them in production. Off by default: the docs map every route
     * of the API, which is useful to attackers too.
     */
    readonly enabledInProduction: boolean;

    /** Path under the global prefix. The raw OpenAPI JSON is served at <path>-json. */
    readonly path: string;

    readonly description: string;
  };

  readonly welcome: {
    /** Serve GET /<prefix> with the API name and version. Set to false to turn it off. */
    readonly enabled: boolean;

    /**
     * In production, only name, version and status are returned: runtime details
     * (Node version, uptime...) help attackers more than they help users.
     */
    readonly exposeDetailsInProduction: boolean;

    /** Link returned in development, handy for onboarding new developers. */
    readonly documentationUrl: string;
  };
}

export const appConfig: AppConfig = {
  name: 'Nest Docker',

  http: {
    globalPrefix: 'api',
    defaultPort: 3000,
    trustProxy: 1,
  },

  cors: {
    origins: [],
    credentials: true,
  },

  security: {
    helmet: true,
    rateLimit: {
      enabled: true,
      ttlSeconds: 60,
      limit: 100,
    },
  },

  docs: {
    enabled: true,
    enabledInProduction: false,
    path: 'docs',
    description: 'REST API built with NestJS',
  },

  welcome: {
    enabled: true,
    exposeDetailsInProduction: false,
    documentationUrl: 'https://docs.nestjs.com',
  },
};

/** True when Swagger UI is served in the current environment. */
export function areApiDocsEnabled(nodeEnv: string): boolean {
  const { enabled, enabledInProduction } = appConfig.docs;
  return enabled && (nodeEnv !== 'production' || enabledInProduction);
}
