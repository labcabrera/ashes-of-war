# Thin wrapper around pnpm, Docker and the scripts of the project. Run `make` to list the targets.
.DEFAULT_GOAL := help

IMAGE_NAME ?= ashes-of-war
IMAGE_TAG  ?= local
BALANCE_REF ?= HEAD

##@ General

.PHONY: help
help: ## Show the available targets
	@awk 'BEGIN {FS = ":.*## "} /^##@ / {printf "\n%s\n", substr($$0, 5); next} /^[a-zA-Z0-9_-]+:.*## / {printf "  %-18s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

##@ Build

.PHONY: install install-browsers build lint format check clean create-image
install: ## Install the dependencies
	pnpm install

install-browsers: ## Download the browser of the browser tests
	pnpm exec playwright install chromium

build: ## Check the types and build the production bundle
	pnpm run build

lint: ## Run static analysis without changing files
	pnpm run lint

format: ## Fix the style problems that ESLint can correct
	pnpm run lint:fix

check: lint test build ## Run lint, tests and build (-j3 runs them at once)

clean: ## Remove the build output and the test reports
	rm -rf dist coverage playwright-report test-results

create-image: ## Build the container image
	docker build --tag $(IMAGE_NAME):$(IMAGE_TAG) .

##@ Testing

.PHONY: test test-unit test-e2e test-watch test-coverage
test: test-unit ## Run the standard build verification tests

test-unit: ## Run the unit tests
	pnpm run test:run

test-e2e: ## Build the application and run the browser tests
	pnpm run test:e2e

test-watch: ## Run the unit tests on every change
	pnpm run test

test-coverage: ## Run the unit tests with a coverage report
	pnpm run coverage

##@ Local execution

.PHONY: compose-up compose-down compose-logs compose-ps
compose-up: ## Build and start the application on http://localhost:8090
	docker compose --profile application up --build --detach --wait

compose-down: ## Stop and remove the local containers
	docker compose --profile '*' down

compose-logs: ## Follow the logs of the local services
	docker compose --profile '*' logs --follow

compose-ps: ## List the local services and their status
	docker compose --profile '*' ps

##@ Development server

.PHONY: dev-serve
dev-serve: ## Serve the sources on http://localhost:5173, reloading on every change
	pnpm run dev

##@ Game balance

.PHONY: balance-report
balance-report: ## List the game values that differ from BALANCE_REF
	pnpm run report:balance $(BALANCE_REF)

##@ Opponent

.PHONY: opponent-report
opponent-report: ## Play battles between the normal and the easy level of the computer
	pnpm run report:opponent normal easy

##@ Release

.PHONY: release-preview release-deploy
release-preview: ## Show the version and notes that merging into master would create
	bash scripts/release-preview.sh

release-deploy: ## Empty the production bucket and upload the application (asks first)
	@printf 'This empties the production bucket before uploading. Type "deploy" to continue: '; \
	read -r answer && test "$$answer" = deploy || { echo "Cancelled." >&2; exit 1; }
	bash scripts/aws-deploy.sh
