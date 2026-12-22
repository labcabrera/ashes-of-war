# Shortcuts for the project scripts. Run `make` to list them.
.DEFAULT_GOAL := help
REF ?= HEAD

.PHONY: help install dev lint lint-fix test test-watch coverage build preview check balance release deploy clean

help: ## List the available commands
	@awk -F ':.*## ' '/^[a-z-]+:.*## / { printf "  %-12s %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

install: ## Install the dependencies
	pnpm install

dev: ## Start the development server on http://localhost:5173
	pnpm run dev

lint: ## Run ESLint
	pnpm run lint

lint-fix: ## Run ESLint and fix what it can
	pnpm run lint:fix

test: ## Run the tests once
	pnpm run test:run

test-watch: ## Run the tests in watch mode
	pnpm run test

coverage: ## Run the tests with a coverage report
	pnpm run coverage

build: ## Check the types and build the production bundle
	pnpm run build

preview: ## Serve the production bundle locally
	pnpm run preview

check: lint test build ## Run lint, tests and build (add -j3 to run them at once)

balance: ## List the game values that differ from a revision (REF=HEAD)
	pnpm run report:balance $(REF)

release: ## Create a git-flow release into master (VERSION=0.2.0)
	@test -n "$(VERSION)" || { echo "Usage: make release VERSION=0.2.0" >&2; exit 1; }
	pnpm run create-release $(VERSION)

deploy: ## Empty the production bucket and upload the application (asks first)
	@printf 'This empties the production bucket before uploading. Type "deploy" to continue: '; \
	read -r answer && test "$$answer" = deploy || { echo "Cancelled." >&2; exit 1; }
	bash aws-deploy.sh

clean: ## Delete the build output and the coverage report
	rm -rf dist coverage
