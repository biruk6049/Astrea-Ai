# Astrea court workspace

## Run
Needs Node.js 22.13 or later (current LTS recommended).

    npm install
    npm run build
    npm start

Open http://localhost:3000. The first account you create is the administrator.
New accounts wait until an administrator gives them a role on the Team page.
Node may print an "experimental" warning for SQLite; the app still runs.

## Develop
Run `npm run dev` (starts both the API server and Vite dev server).

## AI research desk
Copy `.env.example` to `.env`, set `GEMINI_API_KEY`, restart the server.

## Data
Everything is stored in `data/astrea.db`. To back up, stop the server and copy the `data` folder.
An `accounts.local.json` from the earlier build is imported on first run (first account becomes Admin).

## Roles
Admin: everything. Clerk: register and edit cases, hearings, records. Judge: read and use the research desk.

## Before real court use
Host behind HTTPS (set `APP_ORIGIN`, and `HOST` as needed), schedule encrypted backups, get an independent
security review, and confirm that data protection and court rules allow storing case data and sending it to an AI provider.
Not yet included: email verification, password recovery, two-factor sign-in, per-case access limits.
