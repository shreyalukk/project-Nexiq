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

#### Google Sign-In (Supabase)

1. In [Google Cloud Console](https://console.cloud.google.com/auth/clients/create), create an OAuth client ID with application type **Web application**.
2. Add `http://localhost:5173` under **Authorized JavaScript origins**.
3. In **Authorized redirect URIs**, add the callback URL shown for Google in Supabase Auth > Providers. For a hosted Supabase project it is usually `https://<project-ref>.supabase.co/auth/v1/callback`.
4. Enable Google under Supabase Auth > Providers and save the Google client ID and client secret there.
5. In Supabase Auth > URL Configuration, set the local Site URL to `http://localhost:5173` and add `http://localhost:5173/auth/callback` to the allowed redirect URLs.
6. Replace the placeholder `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` values in `frontend/.env` with the project's real values, then restart Vite.

For production, add the deployed website origin in Google Cloud Console and the exact callback route in Supabase's allowed redirect URLs. Keep the Google client secret only in Supabase; never put it in frontend environment variables.
