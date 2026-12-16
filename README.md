# project-Nexiq
A java project of job and internship finder

## NEXIQ – Discover. Connect. Grow.

Full-stack career-tech platform built with **Java Spring Boot**, **React + Vite**, and **Supabase PostgreSQL & Auth**.

### Architecture & Deployment Targets
- **Backend (`backend/`)**: Java 25 LTS + Spring Boot 3.5 REST API (Render / Railway via [Dockerfile](backend/Dockerfile) and [render.yaml](render.yaml))
- **Frontend (`frontend/`)**: React + Vite SPA (Vercel via [vercel.json](frontend/vercel.json))
- **Database & Auth**: Supabase PostgreSQL with Row Level Security + Supabase Auth

### Core Features
- Responsive single-screen landing page with live PostgreSQL opportunity counts
- Supabase Auth (Sign Up, Login, Password Reset, Logout) and Profile Onboarding
- Opportunity Discovery & Details with multi-domain, work mode, compensation, salary, location, experience, and sort filters
- Saved Opportunities & 7-stage Application Tracker (`interested`, `applied`, `assessment`, `interview`, `offer`, `rejected`, `withdrawn`)
- 9-section User Dashboard including Profile Editor & Admin Opportunity Manager
- ATS-Friendly Resume Builder with 3 templates, live preview, and selectable-text PDF export
- Role-based Skill Assessment with transparent weighted readiness scoring and project suggestions
- Backend-secured AI Career Assistant with daily usage limits

### Local Development

#### 1. Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env` and configure `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and optional `AI_API_KEY` / `ADMIN_EMAILS`.
```bash
mvn -f backend/pom.xml spring-boot:run
```

#### 2. Frontend (`frontend/`)
Copy `frontend/.env.example` to `frontend/.env` and configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
```bash
cd frontend
npm install
npm run dev
```
