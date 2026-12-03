# syntax=docker/dockerfile:1

# Versions, overridable at build time with --build-arg
ARG NODE_VERSION=22
ARG PNPM_VERSION=10

# =============================================================================
# Base: shared by every stage
# =============================================================================
FROM node:${NODE_VERSION}-bookworm-slim AS node_base

ARG PNPM_VERSION

WORKDIR /app

# ca-certificates, openssl: outgoing TLS and Prisma engines
# tini: minimal init, forwards signals and reaps zombie processes
RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates openssl tini \
	&& rm -rf /var/lib/apt/lists/*

RUN npm install --global "pnpm@${PNPM_VERSION}" \
	&& npm cache clean --force

COPY --link --chmod=755 docker/node/docker-entrypoint.sh /usr/local/bin/docker-entrypoint

ENV PORT=3000
EXPOSE 3000

# Healthy = GET /health answers with a status below 500.
# The long start period covers the very first run, which generates and installs the project.
HEALTHCHECK --start-period=5m --start-interval=2s --interval=10s --timeout=3s --retries=3 \
	CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + (process.env.HEALTHCHECK_PATH || '/health')).then((r) => process.exit(r.status < 500 ? 0 : 1)).catch(() => process.exit(1))"]

ENTRYPOINT ["tini", "--", "docker-entrypoint"]

# =============================================================================
# Development: sources mounted from the host, hot reload, debugger
# =============================================================================
FROM node_base AS node_dev

ENV NODE_ENV=development

RUN apt-get update \
	&& apt-get install -y --no-install-recommends git procps \
	&& rm -rf /var/lib/apt/lists/*

# Node inspector
EXPOSE 9229

CMD ["pnpm", "exec", "nest", "start", "--watch", "--debug", "0.0.0.0:9229"]

# =============================================================================
# Build: compile TypeScript, then drop development dependencies
# =============================================================================
FROM node_base AS node_build

COPY --link package.json pnpm-lock.yaml ./

RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
	pnpm install --frozen-lockfile

COPY --link . .

RUN set -eux; \
	if [ -f prisma/schema.prisma ]; then pnpm exec prisma generate; fi; \
	pnpm run build; \
	pnpm prune --prod; \
	if [ -f prisma/schema.prisma ] && [ -x node_modules/.bin/prisma ]; then pnpm exec prisma generate; fi; \
	rm -rf src test scripts

# =============================================================================
# Production: minimal image, no build tools, runs as a non-root user
# =============================================================================
FROM node_base AS node_prod

ENV NODE_ENV=production \
	CHECKPOINT_DISABLE=1

# Files are owned by root and read-only for the "node" user:
# the application cannot modify its own code.
COPY --from=node_build /app /app

USER node

# config/ sits next to src/, so the compiled entry point is dist/src/main.js
CMD ["node", "dist/src/main"]
