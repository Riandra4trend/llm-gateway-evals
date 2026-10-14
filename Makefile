# Every target delegates to the npm script of the same purpose, so on a machine
# without make the npm script is the equivalent (`make ci` is `npm run ci`).

.PHONY: help setup env dev dev-console seed start demo evals gate lint lint-fix format typecheck test e2e screenshots build ci compose-check

help: ## List every target
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  %-14s %s\n", $$1, $$2}'

setup: ## Install dependencies and create .env with a random admin token
	npm run setup

env: ## Create .env from .env.example if it does not exist
	npm run env

dev: ## Run the gateway with reload on change (port 8787)
	npm run dev:gateway

dev-console: ## Run the console dev server with a proxy to the gateway (port 5173)
	npm run dev:console

seed: ## Fill the database with seven days of synthetic traffic and eval runs
	npm run seed

start: ## Start the built gateway, which also serves the built console
	npm run start

demo: ## Build, seed and start in one go
	npm run demo

evals: ## Run the evaluation CLI, pass arguments with ARGS="..."
	npm run evals -- $(ARGS)

gate: ## Run the release gate for the ticket-triage staging prompt
	npm run evals:gate

lint: ## Biome plus the repository rules script
	npm run lint

lint-fix: ## Apply Biome fixes
	npm run lint:fix

format: ## Format with Biome
	npm run format

typecheck: ## TypeScript in every workspace
	npm run typecheck

test: ## Unit and integration tests (Vitest, two workers)
	npm test

e2e: ## Playwright smoke run against a freshly seeded gateway
	npm run test:e2e

screenshots: ## Recapture docs/screenshots at 1440x900
	npm run screenshots

build: ## Production build of the console, gateway bundle and eval CLI
	npm run build

ci: ## What CI runs: lint, typecheck, tests, build and the eval gate
	npm run ci

compose-check: ## Validate the compose file without starting containers
	docker compose config --quiet
