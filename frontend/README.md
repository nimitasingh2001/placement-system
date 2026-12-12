# Placement Hub: frontend

The web app for the Placement System. Students find jobs that fit their skills and apply; the placement office manages jobs, students and applications and follows placement numbers.

It talks only to the API in `../backend`. It never connects to the database directly.

## Tech

React and TypeScript, built with Vite. Routing with React Router. Plain CSS (shared classes in `src/index.css`). No UI library.

## Getting started

You need Node.js 20.19 or newer, and the API running (see the root README).

```
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The port is fixed on purpose: the API only allows this address (and `4173` for the preview build) in its CORS list.

The API address comes from `.env.development`:

```
VITE_API_URL=http://localhost:5283
```

Environment files are read when the dev server starts, so restart `npm run dev` after changing one. Anything starting with `VITE_` is visible to every visitor, so never put secrets there.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-checks and creates the production files in `dist/` |
| `npm run preview` | Serves the `dist/` build locally on port 4173 |
| `npm run lint` | Checks the code style and common mistakes |

## Screens

| Who | Address | Screen |
|---|---|---|
| Anyone | `/login`, `/register` | Log in, create an account (roll number and college email) |
| Student | `/jobs` | Jobs that fit the student's CGPA, ranked by skill match, with the skill gap and an Apply button |
| Student | `/applications` | Where each application stands |
| Student | `/profile` | Change phone number and skills (everything else comes from college records) |
| Admin | `/admin` | Placement numbers, applications waiting for a decision, hiring summary |
| Admin | `/admin/manage?tab=jobs` | Manage jobs, students, companies and skills (tabs) |

## Project structure

```
src/
├── api/          client.ts (every request goes through here), types.ts (mirrors the API's JSON)
├── auth/         session storage, auth context and provider
├── components/   AppLayout, route guard, error boundary, small form pieces
├── hooks/        useApi (loading data)
├── lib/          formatting helpers
└── pages/        LoginPage, RegisterPage, student/, admin/ (admin/manage/ holds the tabs)
```

## How it works

- **One door to the API.** `api()` in `src/api/client.ts` adds the base address and the login token, turns error responses into an `ApiError`, and signs the user out when the server rejects the token. `errorMessage()` turns any failure into one friendly sentence.
- **Loading data.** `useApi(path)` returns `data`, `error` and `loading`, and keeps the previous data on screen while reloading.
- **Who is signed in.** `AuthProvider` keeps the session (token, role, student id) in memory and in `localStorage`, and signs the user out when the token expires.
- **Role guards.** `RequireRole` sends signed-out visitors to `/login` and people in the wrong area to their own home. This is only convenience: the API enforces every rule itself.
- **Forms** keep numbers as text while typing and convert them when sending. The API's validation sentences are shown to the user as they are.

## Building for production

1. Set the real API address in `.env.production` (`VITE_API_URL=https://...`). It is baked into the build, so rebuild when it changes.
2. `npm run build`, then upload the contents of `dist/`.
3. The host must serve `index.html` for unknown paths (a "single-page app" rewrite), otherwise refreshing on `/jobs` gives a 404.
4. Add the site's address to `Cors:AllowedOrigins` in the API's settings.

To try a production build on your own machine, create `.env.production.local` (ignored by Git) with `VITE_API_URL=http://localhost:5283`, run `npm run build` and `npm run preview`, and delete the file afterwards.

## Known limits

- The login token is kept in `localStorage`. That is simple, but any script running on the page could read it. Larger systems use `httpOnly` cookies instead.
- There is no refresh token: after 60 minutes the user logs in again.
- No automated tests yet.