# Shortcuts for the nest-docker template.
# Run `make` to list every command.

DOCKER_COMP = docker compose
PROD_COMP   = $(DOCKER_COMP) -f compose.yaml -f compose.prod.yaml
API_CONT    = $(DOCKER_COMP) exec api

.DEFAULT_GOAL := help
.PHONY: help build rebuild up start up-all down restart logs ps sh \
	pnpm nest test test-e2e smoke lint hooks db-shell trust-cert prod-build prod-up prod-down

## -- Docker ----------------------------------------------------------
build: ## Build the images
	@$(DOCKER_COMP) build --pull

rebuild: ## Rebuild the images from scratch (no cache)
	@$(DOCKER_COMP) build --pull --no-cache

up: ## Start the containers and wait until they are healthy
	@$(DOCKER_COMP) up --detach --wait

start: build up hooks ## Build and start everything (first run generates the project)
	@echo "Ready: https://localhost/api  (API docs: https://localhost/api/docs)"

up-all: ## Start with the optional services too (Redis, Mailpit)
	@$(DOCKER_COMP) --profile redis --profile mailer up --detach --wait

down: ## Stop and remove the containers (data is kept)
	@$(DOCKER_COMP) --profile redis --profile mailer down --remove-orphans

restart: down up ## Restart the containers

logs: ## Follow the logs
	@$(DOCKER_COMP) logs --tail=50 --follow

ps: ## List the containers and their health
	@$(DOCKER_COMP) ps

sh: ## Open a shell in the API container
	@$(API_CONT) bash

## -- NestJS / pnpm --------------------------------------------------
pnpm: ## Run pnpm, e.g. make pnpm c="add zod"
	@$(API_CONT) pnpm $(c)

nest: ## Run the Nest CLI, e.g. make nest c="g resource users"
	@$(API_CONT) pnpm exec nest $(c)

test: ## Run the unit tests
	@$(API_CONT) pnpm test

test-e2e: ## Run the end-to-end tests
	@$(API_CONT) pnpm test:e2e

smoke: ## Check the running stack answers correctly, through Caddy
	@$(DOCKER_COMP) exec -e BASE_URL=http://caddy api pnpm smoke

lint: ## Lint and fix the code
	@$(API_CONT) pnpm lint

## -- Git -----------------------------------------------------------
hooks: ## Enable the git hooks in .githooks (commit message check)
	@if [ -d .git ]; then \
		git config core.hooksPath .githooks && echo "Git hooks enabled."; \
	else \
		echo "Not a git repository yet: run git init, then make hooks."; \
	fi

## -- Database --------------------------------------------------------
db-shell: ## Open psql on the database
	@$(DOCKER_COMP) exec database sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

## -- Local HTTPS -----------------------------------------------------
trust-cert: ## Trust the local HTTPS certificate (macOS, asks for your password)
	@$(DOCKER_COMP) cp caddy:/data/caddy/pki/authorities/local/root.crt /tmp/caddy-root.crt
	@sudo security add-trusted-cert -d -r trustRoot -k /Library/Keychains/System.keychain /tmp/caddy-root.crt
	@echo "Certificate trusted. Restart your browser."

## -- Production ------------------------------------------------------
prod-build: ## Build the production images
	@$(PROD_COMP) build --pull

prod-up: ## Start in production mode
	@$(PROD_COMP) up --detach --wait

prod-down: ## Stop production mode
	@$(PROD_COMP) down --remove-orphans

## -- Help ------------------------------------------------------------
help: ## Show this help
	@grep -E '(^[a-zA-Z0-9_-]+:.*?## .*$$)|(^## )' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {if ($$0 ~ /^## /) {printf "\n\033[33m%s\033[0m\n", substr($$0, 4)} else {printf "  \033[32m%-12s\033[0m %s\n", $$1, $$2}}'
	@echo ""
