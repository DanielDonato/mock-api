.PHONY: dev run stop logs install db-push

dev: ## Start infra + all services
	docker compose up -d
	@echo "Waiting for databases to be healthy..."
	@docker compose wait postgres scylla 2>/dev/null || true
	@npm --prefix api install --silent 2>/dev/null | true
	@npm --prefix mock-server install --silent 2>/dev/null | true
	@npm --prefix web install --silent 2>/dev/null | true
	@trap 'kill 0' INT; \
	  npm --prefix api run dev & \
	  npm --prefix mock-server run dev & \
	  npm --prefix web run dev & \
	  wait

run: ## Run npm run dev in all apps (no infra)
	@trap 'kill 0' INT; \
	  npm --prefix api run dev & \
	  npm --prefix mock-server run dev & \
	  npm --prefix web run dev & \
	  wait

db-push: ## Push Prisma schema to database and regenerate client
	npm --prefix api run db:push

stop: ## Stop all services and infra
	docker compose down
	@pkill -f "ts-node-dev" 2>/dev/null || true
	@pkill -f "next dev" 2>/dev/null || true

install: ## Install all dependencies
	npm --prefix api install
	npm --prefix mock-server install
	npm --prefix web install

logs: ## Tail docker infra logs
	docker compose logs -f

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

.DEFAULT_GOAL := help
