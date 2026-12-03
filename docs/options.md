# Options and environment variables

There are two kinds of settings:

| Where | What | Committed |
|---|---|---|
| `config/` | How the application behaves: route prefix, CORS, Caddy rules... | yes |
| `.env` | Secrets and values that differ per environment: passwords, domain, ports | **never** |

## config/app.config.ts

Every option is documented in the file itself. The most common ones:

| Option | Default | Effect |
|---|---|---|
| `name` | `Nest Docker` | Name returned by `GET /api` and shown in logs |
| `http.globalPrefix` | `api` | Prefix of every route. `''` serves routes at the root. `/health` is never prefixed. |
| `http.defaultPort` | `3000` | Port used when `PORT` is not set |
| `http.trustProxy` | `1` | Trust Caddy's `X-Forwarded-*` headers so `req.ip` is the real client IP |
| `cors.origins` | `[]` | Browser origins allowed to call the API (empty = CORS disabled) |
| `security.helmet` | `true` | Security HTTP headers (Helmet) |
| `security.rateLimit` | 100 requests / 60 s per IP | Requests above the limit get HTTP 429 |
| `docs.enabled` | `true` | Serve Swagger UI at `/api/docs` (see [API docs](api-docs.md)) |
| `docs.enabledInProduction` | `false` | Also serve it in production |
| `welcome.enabled` | `true` | Serve `GET /api` |
| `welcome.exposeDetailsInProduction` | `false` | Return runtime details in production |

Two of them can be overridden from the environment: `PORT` and `CORS_ORIGINS` (comma-separated).

### Rate limiting

The limit applies to every route, except `/health`. Adjust it per route:

```ts
import { SkipThrottle, Throttle } from '@nestjs/throttler';

@Throttle({ default: { limit: 5, ttl: 60_000 } })   // 5 attempts per minute
@Post('login')
login() {}

@SkipThrottle()                                       // no limit
@Get('public-feed')
feed() {}
```

Counters are kept in memory, per API instance. When you run several instances,
switch to a shared Redis storage (`@nest-lab/throttler-storage-redis`), otherwise
each instance counts on its own.

## config/env.config.ts

Declares every environment variable the API reads, with its type, and validates
them when the API starts. A missing or invalid value stops the API immediately:

```
Error: Invalid environment variables:
  - PORT: Too big: expected number to be <=65535
  - MERCURE_JWT_SECRET: still uses the default placeholder secret, set a real value

Check your .env file or compose.yaml.
```

In production, the placeholder secrets from `compose.yaml` (`!ChangeMe!`...) are refused.

Read variables through the validated object, never through `process.env`:

```ts
import { env } from '../config/env.config';

env.PORT;          // number | undefined, already converted
env.CORS_ORIGINS;  // string[] | undefined, already split
```

To add a variable, declare it in the schema of `config/env.config.ts`, then pass it
to the `api` service in `compose.yaml`.

## config/caddy/Caddyfile

Reverse proxy, HTTPS, compression, security headers and Mercure. In development
the file is mounted live: edit it, then run `docker compose restart caddy`.

## .env

Docker Compose reads a `.env` file at the root automatically. Example:

```bash
SERVER_NAME=api.example.com
POSTGRES_PASSWORD=a-long-random-password
```

### General

| Variable | Default | Role |
|---|---|---|
| `SERVER_NAME` | `localhost` | Domain served by Caddy, and the name on its HTTPS certificate |
| `HTTP_PORT` | `80` | Published HTTP port |
| `HTTPS_PORT` | `443` | Published HTTPS port |
| `HTTP3_PORT` | `443` | Published UDP port for HTTP/3 |
| `IMAGES_PREFIX` | `app-` | Image name prefix: images are `<prefix>api` and `<prefix>caddy`. Set it to your registry, e.g. `ghcr.io/acme/my-saas/` |
| `IMAGES_TAG` | `latest` | Image tag, e.g. a release version `1.4.0` |
| `CORS_ORIGINS` | *(from config)* | Overrides `cors.origins` |

### Project generation (first run)

| Variable | Default | Role |
|---|---|---|
| `APP_NAME` | `app` | `name` field of the generated `package.json` |
| `NEST_CLI_VERSION` | `latest` | Nest CLI version used to generate the project |

### Database

| Variable | Default |
|---|---|
| `POSTGRES_VERSION` | `17` |
| `POSTGRES_DB` | `app` |
| `POSTGRES_USER` | `app` |
| `POSTGRES_PASSWORD` | `!ChangeMe!` |

The API receives a ready-to-use `DATABASE_URL`.

### Mercure

| Variable | Default | Role |
|---|---|---|
| `CADDY_MERCURE_JWT_SECRET` | `!ChangeThisMercureHubJWTSecretKey!` | Token signing key, at least 256 bits |
| `MERCURE_ISSUER` | `https://localhost` | Expected `iss` claim in tokens |

### Caddy (advanced)

| Variable | Role |
|---|---|
| `GLOBAL_OPTIONS` | Caddy global options, e.g. `debug` |
| `CADDY_EXTRA_CONFIG` | Extra blocks (other sites, snippets) |
| `CADDY_SERVER_EXTRA_DIRECTIVES` | Directives added to the main site |
| `MERCURE_EXTRA_DIRECTIVES` | Directives added to the Mercure hub, e.g. `cors_origins https://app.example.com` |

### Image versions

```bash
docker compose build --build-arg NODE_VERSION=24 --build-arg PNPM_VERSION=10
```
