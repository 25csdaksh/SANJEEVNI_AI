# 🏥 Sanjeevni AI — Hospital Management System

An enterprise-grade, highly scalable Hospital Management System built with modern web technologies, strict type safety, micro-architecture design, and modular branch separation.

---

## 🚀 Tech Stack

### **Frontend** (`frontend` branch)
* **Framework:** Next.js 14 (App Router)
* **Language:** TypeScript (Strict Mode)
* **Styling:** Tailwind CSS
* **HTTP Client:** Centralized Axios Client
* **Icons:** Lucide React

### **Backend** (`backend` branch)
* **Runtime:** Node.js / Express
* **ORM:** Prisma ORM
* **Caching & Queue:** Redis & BullMQ

### **Database** (`database` branch)
* **Database Engine:** PostgreSQL
* **Schema Management:** Prisma Migrations

---

## 📂 Project Architecture & Branching Strategy

The repository follows a clean, isolated branch strategy:

| Branch Name | Primary Scope | Responsibilities |
| :--- | :--- | :--- |
| **`main`** | Production | Stable, production-ready integrated codebase |
| **`frontend`** | Frontend Foundation | Next.js App Shell, Reusable UI Components, Axios Client |
| **`backend`** | Server Services | REST APIs, Middleware, Background Queues, Authentication |
| **`database`** | Data Models | PostgreSQL Schemas, Prisma Data Models, Migration Scripts |

---

## 🛠️ Getting Started

### 1. Installation
Clone the repository and switch to the `frontend` branch:

```bash
git clone https://github.com/25csdaksh/SANJEEVNI_AI.git
cd SANJEEVNI_AI
git checkout frontend
```

### 2. Running Dev Server (when frontend package is present)
```bash
npm run dev
```

---

## 📄 License
Privately developed for Hospital ERP Management — Sanjeevni AI.
