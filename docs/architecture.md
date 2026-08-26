# Hospital ERP - Architecture Overview

## Monorepo Layout
- **`frontend/`**: Next.js 14+ with App Router, TypeScript, Tailwind CSS, Axios, React Hook Form, Zod.
- **`backend/`**: Express.js REST API with TypeScript, Prisma ORM (PostgreSQL), Redis (ioredis), BullMQ background jobs, rate limiting, and centralized error handling.
- **`database/`**: PostgreSQL schema definitions and seeds.
- **`docker/`**: Infrastructure service configurations.

## API Versioning
All backend endpoints are scoped under versioned paths: `/api/v1`

### Base Endpoints
- `GET /api/v1/health` - Comprehensive system health check (Express, Prisma/PostgreSQL, Redis).

### Planned Module Namespaces
- `/api/v1/auth`
- `/api/v1/users`
- `/api/v1/patients`
- `/api/v1/doctors`
- `/api/v1/appointments`
