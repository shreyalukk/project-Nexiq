# project-Nexiq
A java project of job and internship finder

## NEXIQ – Discover. Connect. Grow.

Full-stack career-tech platform built with **Java Spring Boot**, **React + Vite**, and **Supabase PostgreSQL & Auth**.

### Project Structure

```
project-Nexiq/
├── backend/   # Java 21 + Spring Boot 3.5 REST API (Render / Railway ready)
└── frontend/  # React + Vite SPA (Vercel ready)
```

### Local Development

#### 1. Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env` (or export the environment variables) and run:
```bash
mvn -f backend/pom.xml spring-boot:run
```
Endpoints:
- `GET /api/health`
- `GET /api/public/stats`
- `GET /api/public/domains`

#### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server proxies `/api/*` requests to `http://localhost:8080`.
