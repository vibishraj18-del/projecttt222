# Student Management System

Full-stack Student Management System built with **React (Vite)**, **Node.js (Express)**, and **PostgreSQL**.

## Project Structure

- `backend/` — Express REST API (`GET/POST/PUT/DELETE /api/students`, `/api/students/stats`, `/api/health`) and PostgreSQL schema/seed script
- `frontend/` — React + Vite dashboard with search, course/status filters, summary stats, and add/edit/delete student workflows

## Setup

### 1. Database & Backend

1. Ensure PostgreSQL is running locally and update `backend/.env` if your credentials differ from `postgres:postgres@localhost:5432`.
2. Initialize the database, table, and sample rows:
   ```bash
   cd backend
   npm install
   npm run db:init
   npm run dev
   ```
   The API runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.
