# API Mock Platform

A study project for building a mock API server platform.

## Structure

- `api/` — REST API (Node.js + Express + Prisma + PostgreSQL)
- `mock-server/` — Mock server engine (Node.js + Express + ScyllaDB)
- `web/` — Dashboard UI (Next.js)

## Infrastructure

Start the required services with Docker:

```bash
docker compose up -d
```

## Running each app

```bash
# API
cd api && npm install && npm run dev

# Mock Server
cd mock-server && npm install && npm run dev

# Web
cd web && npm install && npm run dev
```
