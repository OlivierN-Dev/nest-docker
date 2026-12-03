#!/bin/sh
#
# Container entry point for the API.
#
# Runs before the main command (see CMD in the Dockerfile):
#   1. first run in development: generates a NestJS project around the template files
#   2. installs dependencies when node_modules is missing
#   3. applies Prisma migrations when Prisma is set up
#
# Arbitrary commands (`docker compose run api sh`) skip all of this.

set -e

# Packages the template code relies on, added to every generated project.
TEMPLATE_DEPENDENCIES='@nestjs/swagger @nestjs/throttler class-transformer class-validator helmet zod'
TEMPLATE_DEV_DEPENDENCIES='@commitlint/cli @commitlint/config-conventional'

log() {
	printf '[entrypoint] %s\n' "$1"
}

if [ "$1" = 'node' ] || [ "$1" = 'pnpm' ]; then

	if [ "$NODE_ENV" != 'production' ]; then

		# 1. No project yet: generate a fresh NestJS project.
		if [ ! -f package.json ]; then
			log 'No package.json found, generating a new NestJS project...'

			# Every choice is passed explicitly so the CLI never waits for an answer:
			#   --type cjs        CommonJS + Jest (the template code and tests expect it;
			#                     the CLI default is ESM + Vitest)
			#   --no-observe      do not install the @nestjs/observe SaaS SDK
			#   --skip-skills     do not add AI agent skill files
			#   --no-interactive  never prompt, even when a TTY is attached
			# The CLI resolves --directory relative to the current folder, even when it is
			# absolute, so it runs from inside the temporary folder.
			tmp="$(mktemp -d)"
			(
				cd "$tmp"
				pnpm dlx "@nestjs/cli@${NEST_CLI_VERSION:-latest}" new "${APP_NAME:-app}" \
					--directory app \
					--package-manager pnpm \
					--type cjs \
					--no-observe \
					--skip-skills \
					--skip-git \
					--skip-install \
					--strict \
					--no-interactive
			)

			if [ ! -f "$tmp/app/package.json" ]; then
				log "Project generation failed: no package.json in $tmp/app"
				exit 1
			fi

			# Drop Nest's "Hello World" files: the template provides its own starting code.
			rm -f "$tmp/app/src/app.controller.ts" \
				"$tmp/app/src/app.controller.spec.ts" \
				"$tmp/app/src/app.service.ts"

			# -n: never overwrite a template file (README, src/main.ts, config...).
			cp -Rpn "$tmp/app/." .
			rm -rf "$tmp"

			# config/ sits next to src/, so the compiled entry point moves to dist/src/.
			npm pkg set scripts.start:prod='node dist/src/main'
			npm pkg set scripts.smoke='ts-node --transpile-only scripts/smoke-test.ts'

			# Also installs every other dependency of the generated project.
			log 'Adding the dependencies used by the template...'
			# shellcheck disable=SC2086 # word splitting is intended: one argument per package
			pnpm add $TEMPLATE_DEPENDENCIES
			# shellcheck disable=SC2086
			pnpm add --save-dev $TEMPLATE_DEV_DEPENDENCIES

			log 'NestJS project generated.'
		fi

		# 2. Missing dependencies (first run, fresh clone...): install them.
		if [ -z "$(ls -A node_modules 2>/dev/null)" ]; then
			log 'Installing dependencies...'
			pnpm install
		fi
	fi

	# 3. Prisma detected: generate the client (development) and apply migrations.
	if [ -f prisma/schema.prisma ] && [ -x node_modules/.bin/prisma ]; then
		if [ "$NODE_ENV" != 'production' ]; then
			node_modules/.bin/prisma generate
		fi

		if [ -n "$(ls -A prisma/migrations 2>/dev/null)" ]; then
			log 'Applying database migrations...'
			node_modules/.bin/prisma migrate deploy
		fi
	fi
fi

exec "$@"
