# Deploying to production

This example deploys to a single Linux server running Docker. The same approach
works on any host that supports Docker Compose.

## 1. Prepare the server

- Install Docker Engine and the Compose plugin.
- Point your domain (`A`/`AAAA` record) to the server IP.
- Open ports **80/tcp**, **443/tcp** and **443/udp**.

## 2. Set the secrets

On the server, create a `.env` file (never committed):

```bash
SERVER_NAME=api.example.com
MERCURE_ISSUER=https://api.example.com
POSTGRES_PASSWORD=<openssl rand -base64 32>
CADDY_MERCURE_JWT_SECRET=<openssl rand -base64 32>
```

The `!ChangeMe!` defaults must **never** reach production.

## 3. Build and start

```bash
docker compose -f compose.yaml -f compose.prod.yaml build --pull
docker compose -f compose.yaml -f compose.prod.yaml up --wait
```

or `make prod-build && make prod-up`.

Caddy obtains the HTTPS certificate on its own. Prisma migrations, if any, are
applied before the API starts.

## What production mode changes

| | Development | Production |
|---|---|---|
| Image | sources mounted, all dependencies | compiled code, production dependencies only |
| User | root | `node` (unprivileged) |
| Filesystem | read-write | **read-only** (`/tmp` in memory) |
| Linux capabilities | default | **all dropped** |
| Debugger, database port | open on 127.0.0.1 | closed |
| `GET /api` | full details | name, version, status only |
| Mercure debug UI | enabled | disabled |
| HSTS | no | yes (1 year) |

## Deploying a released version

Every release publishes versioned images to your registry (see [releases](releases.md)):
`ghcr.io/<owner>/<repo>/api:1.4.0` on GitHub, `registry.gitlab.com/<group>/<project>/api:1.4.0`
on GitLab. The server then only pulls and starts them, with no build:

```bash
# .env on the server
IMAGES_PREFIX=ghcr.io/acme/my-saas/
IMAGES_TAG=1.4.0
```

```bash
docker compose -f compose.yaml -f compose.prod.yaml pull api caddy
docker compose -f compose.yaml -f compose.prod.yaml up --wait --no-build
```

Rolling back is the same command with the previous version in `IMAGES_TAG`.
For a private registry, run `docker login` on the server first.

## Going further

- **Managed database** (RDS, Neon, Scaleway...): stop using the `database` service
  and pass `DATABASE_URL` to the API directly.
- **Backups**: schedule a regular `pg_dump` of the `database_data` volume.
