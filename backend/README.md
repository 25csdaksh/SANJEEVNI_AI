# 🏥 Sanjeevni Hospital ERP — Centralized Backend API (Phase 0 Foundation)

Enterprise-grade, modular, production-ready NestJS Backend API service for the Sanjeevni Hospital ERP Platform.

---

## 🏛️ System Architecture

```text
Public Website ──┐
Admin Portal ────┤
Doctor Portal ───┼──► Centralized NestJS Backend API ──► PostgreSQL (Prisma ORM)
Patient Portal ──┘                             └──► Redis & BullMQ
```

---

## 🚀 Tech Stack

* **Runtime:** Node.js (v20+) / NestJS 10
* **Language:** TypeScript
* **Database & ORM:** PostgreSQL 16 & Prisma ORM 5
* **Caching & Queue:** Redis 7 & BullMQ
* **Auth & Security:** JWT Access/Refresh Tokens, Passport.js, bcrypt, Helmet, CORS
* **Validation & Types:** class-validator, class-transformer
* **API Documentation:** Swagger / OpenAPI (`/api/docs`)
* **DevOps & Containerization:** Multi-stage Docker & Docker Compose

---

## 📂 Project Structure

```text
backend/
├── src/
│   ├── main.ts
│   ├── app.module.ts
│   ├── config/
│   ├── common/
│   │   ├── constants/
│   │   ├── decorators/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── prisma/
│   │   └── redis/
│   ├── auth/
│   ├── users/
│   ├── patients/
│   ├── doctors/
│   ├── departments/
│   ├── health/
│   └── jobs/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── test/
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── nest-cli.json
├── package.json
└── tsconfig.json
```

---

## 🛠️ Quick Start & Local Setup

### 1. Installation
```bash
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Database Migration & Seeding
```bash
# Generate Prisma Client
npm run prisma:generate

# Run Database Migrations
npx prisma migrate dev --name init

# Seed Roles & Initial Super Admin User
npm run prisma:seed
```

### 4. Running the Backend API
```bash
# Development Mode
npm run start:dev

# Production Build & Start
npm run build
npm run start:prod
```

### 5. Accessing Swagger API Documentation
Open your browser at:
[http://localhost:5000/api/docs](http://localhost:5000/api/docs)

---

## 🐳 Docker Deployment

To spin up Backend, PostgreSQL, and Redis containers together:

```bash
docker-compose up -d --build
```

---

## 🧪 Testing & Verification

```bash
# Unit Tests
npm run test

# Linting
npm run lint

# Type Check & Build
npm run build
```
