# Nest Docker

A [Docker](https://www.docker.com/)-based installer and runtime for [NestJS](https://nestjs.com),
inspired by [dunglas/symfony-docker](https://github.com/dunglas/symfony-docker).

One command gives you a NestJS API served over HTTPS, with a database, real-time
updates and a debugger, ready for development, CI and production.

## Features

- Production, development and CI ready
- Generates a fresh NestJS project on first run, with clean starter code
- Interactive API documentation (Swagger), generated from the code
- Request validation and a single JSON format for every error
- Security headers (Helmet) and rate limiting out of the box
- Environment variables validated at startup, placeholder secrets refused in production
- Automatic HTTPS in development and production, HTTP/3 and compression (Caddy)
- Built-in [Mercure](https://mercure.rocks) hub for real-time updates
- Hot reload and a Node debugger wired to VS Code
- PostgreSQL by default, Redis and Mailpit on demand
- Prisma migrations applied automatically on startup, when Prisma is installed
- Slim, rootless, read-only production image
- Automated versioning and changelog with semantic-release, on GitHub or GitLab
- Versioned Docker images published to your registry on every release
- Commit messages checked locally (git hook) and in CI (commitlint)
- Dependency updates with Renovate, image vulnerability scan with Trivy
- Dev Container support
- pnpm, Debian slim, healthchecks everywhere, a Makefile for common tasks

## Philosophy

This is a **template**, not a framework: the code is copied into your project once,
then it is yours. There is no dependency to upgrade and no base class to extend.
Everything in `src/` is plain NestJS that you can change or delete.

To keep it that way, one rule decides what goes in:

> Code ships in the template only if **every** project needs it **from day one**,
> and it is **painful to add later**. Everything else is a recipe in `docs/`.

That is why request validation and the error format are built in (retrofitting
them after 30 endpoints hurts), while Prisma, authentication or job queues are
documented recipes (each project sets them up differently).

## Getting started

Requirements: [Docker Desktop](https://docs.docker.com/desktop/), or Docker Engine with Compose 2.20 or later.

Create a new project:

```bash
npm create nest-docker@latest my-api     # or: pnpm create nest-docker my-api
cd my-api
make start
```

Or work from a copy of this repository:

```bash
cp .env.example .env     # optional in development, documents every setting
docker compose build --pull
docker compose up --wait
```

Or, with the Makefile:

```bash
make start
```

The first run generates the NestJS project in the current folder, which takes a
minute or two. Then open **https://localhost/api** and accept the self-signed
certificate (or run `make trust-cert` once to get rid of the warning).

```json
{
  "name": "Nest Docker",
  "version": "0.0.1",
  "status": "ok",
  "details": { "environment": "development", "node": "v22.x", "...": "..." }
}
```

Stop everything with `docker compose down --remove-orphans` (or `make down`).

## Project layout

```
config/                       Everything you are meant to tweak
  app.config.ts               app name, route prefix, port, CORS, proxy, API docs, welcome route
  env.config.ts               environment variables: declared, typed, validated at startup
  caddy/Caddyfile             HTTPS, compression, security headers, Mercure

src/
  main.ts                     Starts the server. Stable base: edit only for specific needs.
  app.module.ts               Root module: register your feature modules here.
  common/                     Shared code: error filter, validation pipe, error DTO
  modules/
    health/                   GET /health, used by the Docker healthcheck (keep it)
    welcome/                  GET /api, example module (safe to delete)

test/                         End-to-end tests (app, validation and error format)
scripts/smoke-test.ts         Checks a running stack answers correctly

docker/                       Technical files, not meant to be edited
Dockerfile                    Node image: base, dev, build, prod stages
compose.yaml                  Services shared by every environment
compose.override.yaml         Development overrides (loaded automatically)
compose.prod.yaml             Production overrides
.releaserc.js                 Versioning rules (semantic-release)
commitlint.config.cjs         Commit message rules
renovate.json                 Automated dependency updates
.env.example                  Every environment variable, documented
.githooks/commit-msg          Local commit message check (enable with make hooks)
.github/, .gitlab-ci.yml      CI pipelines for GitHub and GitLab
```

Secrets and per-environment values go in a `.env` file at the root, never committed.
`.env.example` lists every variable with its default.

## What is running

```
             https://localhost  (HTTP/1.1, HTTP/2, HTTP/3)
                        |
                +-------v--------+
                |     caddy      |   TLS, compression, security headers
                |  + Mercure hub |   /.well-known/mercure
                +-------+--------+
                        | reverse proxy
                +-------v--------+
                |      api       |   NestJS (Node 22, pnpm)
                +---+--------+---+
                    |        |
          +---------v-+  +---v-----+  +----------+
          | database  |  |  redis  |  | mailpit  |
          | Postgres  |  | optional|  | optional |
          +-----------+  +---------+  +----------+
```

| URL | Service |
|---|---|
| https://localhost/api | welcome endpoint |
| https://localhost/api/docs | API documentation (Swagger UI, development) |
| https://localhost/health | healthcheck |
| https://localhost/.well-known/mercure | Mercure hub |
| https://localhost/.well-known/mercure/debug/ | Mercure debug UI (development) |
| http://localhost:8025 | Mailpit (`mailer` profile) |
| `localhost:5432` | PostgreSQL (development) |
| `localhost:9229` | Node debugger (development) |

## Your first module

```bash
make nest c="g resource users"
```

Then register `UsersModule` in `src/app.module.ts`. Routes are served under the
prefix set in `config/app.config.ts`: `GET /api/users`.

`src/modules/welcome` shows the structure to follow: a module, a controller that
only handles HTTP, a service that holds the logic, and a `dto/` folder. Validate
input with class-validator decorators on your DTOs: see [docs/validation-and-errors.md](docs/validation-and-errors.md).

To remove the welcome route, delete `src/modules/welcome` and its line in
`src/app.module.ts`. Declaring your own `GET /api` also works: yours takes precedence.

## Everyday commands

```bash
make                              # list every command
make logs                         # follow the logs
make sh                           # shell in the API container
make pnpm c="add zod"             # add a dependency
make test                         # unit tests
make test-e2e                     # end-to-end tests
make smoke                        # check the running stack through Caddy
make up-all                       # also start Redis and Mailpit
make hooks                        # enable the commit message check (after git init)
```

## Documentation

1. [Options and environment variables](docs/options.md)
2. [Input validation and error format](docs/validation-and-errors.md)
3. [API documentation (Swagger)](docs/api-docs.md)
4. [Using an existing NestJS project](docs/existing-project.md)
5. [Optional services: Redis, Mailpit and more](docs/extra-services.md)
6. [Real-time updates with Mercure](docs/mercure.md)
7. [Adding Prisma](docs/prisma.md)
8. [Debugging](docs/debugging.md)
9. [TLS certificates](docs/tls.md)
10. [Deploying to production](docs/production.md)
11. [Versioning, releases and commit conventions](docs/releases.md)
12. [Keeping a project up to date](docs/updating.md)
13. [Troubleshooting](docs/troubleshooting.md)

## License

[MIT](LICENSE). Projects created from this template can use any license.

## Credits

Architecture and philosophy borrowed from [symfony-docker](https://github.com/dunglas/symfony-docker)
by Kevin Dunglas, adapted to the Node.js ecosystem.
