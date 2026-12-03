# Troubleshooting

## `docker compose up --wait` fails or times out on first run

Generating the project and installing dependencies takes time. Watch what happens:

```bash
docker compose logs -f api
```

## "port is already allocated" on 80 or 443

Another program uses the port (a local web server, another Docker project).
Change the published ports:

```bash
HTTP_PORT=8080 HTTPS_PORT=8443 HTTP3_PORT=8443 docker compose up --wait
```

The API is then at https://localhost:8443/api.

## Hot reload does not trigger

On macOS and Windows, file events cross the VM boundary. If a change is not
detected, switch to polling:

```yaml
# compose.override.yaml, api service
environment:
  TSC_WATCHFILE: DynamicPriorityPolling
  TSC_WATCHDIRECTORY: DynamicPriorityPolling
```

## On Linux, generated files belong to root

In development the container runs as root, to avoid permission issues on the
mounted folder. Take ownership back with:

```bash
docker compose run --rm api chown -R "$(id -u):$(id -g)" .
```

## "Ignored build scripts" with pnpm

pnpm 10 does not run dependency `postinstall` scripts without permission. For a
package that needs one (Prisma, argon2, bcrypt, sharp...), add it to
`pnpm.onlyBuiltDependencies` in `package.json`, see [Prisma](prisma.md).

## Certificate error in the browser

Expected locally until Caddy's authority is trusted: see [TLS](tls.md).

## Changed the route prefix and something broke

The prefix in `config/app.config.ts` applies to every route except `/health`.
Update any client, test or link that hardcodes `/api`. The e2e tests and the
smoke test read the prefix from the config, so they follow automatically.

## Starting over

```bash
docker compose down --remove-orphans --volumes   # WARNING: also deletes the database
docker compose build --pull --no-cache
docker compose up --wait
```
