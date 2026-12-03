# Adding Prisma

PostgreSQL is already running and the API receives `DATABASE_URL`. Install Prisma:

```bash
make pnpm c="add @prisma/client"
make pnpm c="add prisma"            # as a regular dependency, see below
make pnpm c="exec prisma init"
```

## Allow build scripts (pnpm 10)

pnpm 10 blocks dependency `postinstall` scripts by default. Prisma, and other native
packages such as `argon2`, need them. Add this to `package.json`:

```json
"pnpm": {
  "onlyBuiltDependencies": ["@prisma/client", "@prisma/engines", "prisma", "argon2"]
}
```

then run `make pnpm c="install"`.

## Binaries for the container

The image runs Debian bookworm. In `prisma/schema.prisma`:

```prisma
generator client {
  provider      = "prisma-client-js"
  binaryTargets = ["native", "debian-openssl-3.0.x"]
}
```

`native` also covers running Prisma from your own machine.

## First migration

```bash
make pnpm c="exec prisma migrate dev --name init"
```

## What the template does for you

Every time the `api` container starts, if `prisma/schema.prisma` exists:

| Environment | Action |
|---|---|
| development | `prisma generate`, then `prisma migrate deploy` when migrations exist |
| production | `prisma migrate deploy` when migrations exist |

**Why `prisma` as a regular dependency?** The production image only contains
production dependencies. For migrations to run automatically on deploy, the CLI
must be there. If you prefer running migrations separately (a dedicated CI job),
keep it in `devDependencies`: the step is then simply skipped in production.
