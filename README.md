# ProjectVerse — Personal Developer Portfolio for Kruthi S.

ProjectVerse is a full-stack React, TypeScript, Tailwind CSS, Express, and PostgreSQL (Cloud SQL) developer portfolio with a private authenticated Admin Dashboard (`/admin`) for adding projects, managing per-project file folders, uploading screenshots/ZIPs/PDFs, and editing profile, education, skills, and timeline entries without modifying source code.

## Architecture

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router (`/`, `/about`, `/projects`, `/projects/:slug`, `/admin`).
- **Backend**: Express (`server.ts`) serving `/api/*` endpoints and Vite/static assets on port `3000`.
- **Database**: Managed PostgreSQL (Cloud SQL via Drizzle ORM in `src/db/schema.ts`), storing portfolio settings, education, timeline milestones, skills, categories, projects, contact messages, and permanent binary file storage (`project_files` + `file_blobs`).
- **Authentication**: Firebase Authentication (Google Sign-In) verified server-side by `firebase-admin` in `src/middleware/auth.ts`.

## First-Time Administrator Login & Setup

1. Navigate to `/admin` and click **Sign in with Google**.
2. `kruthi.s1234@gmail.com` is pre-authorized in the `admin_allowlist` table. Additionally, the very first Google account that signs in is automatically granted Admin access if no admin account exists yet.
3. Once signed in to `/admin`:
   - Go to **Profile & Contact** to upload your real personal photograph (never cropped or altered) and optionally add your LinkedIn URL or phone number.
   - Click **+ ADD NEW PROJECT** to publish new projects, upload thumbnails, multiple screenshots, ZIP archives, source files, PDFs, or videos.
   - Use **Project Folders** to organize files under `ProjectVerse/Projects/<ProjectName>/` and toggle **Public** vs **Private** visibility per file.
   - Go to **Inbox & Access** to view visitor contact submissions and authorize additional Google admin emails.

## Environment Variables

See `.env.example` for optional runtime configuration:
- `ADMIN_EMAIL` (optional comma-separated list of admin emails)
- `CONTACT_WEBHOOK_URL` (optional HTTPS webhook endpoint to forward contact form submissions)
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` (provisioned automatically by Cloud SQL in AI Studio)
