# DLL Campus Parking Slot Occupancy Indicator

A manually managed campus parking application for Dalubhasaan ng Lungsod ng Lucena. The public pages show current parking status; authorized parking personnel can update slots and record vehicle entries and exits. There are no sensors, reservations, or payments.

## Design references

The implementation uses the SVG exports in `figma-finalized-design/` as the visual reference. Confirmed data in those exports includes 11 Front Faculty Parking slots and eight provisional Event / Overflow slots, initially closed. Rear Faculty Parking has no confirmed capacity or slot layout, so it remains pending and has no seeded slots. The exports do not include a Reports screen or an About screen; report data is available through the API, while About uses the shared site shell and brief system copy. The source exports also omit a distinct unverified color; the neutral gray used for “Closed” is reused for “Unverified”.

## Requirements

- Node.js 20 or newer and npm
- Python 3.11 or newer
- SQLite (included with Python)

## Local setup

1. Copy `backend/.env.example` to `backend/.env` and set a long random `DJANGO_SECRET_KEY`. The app stores its SQLite database in `backend/db.sqlite3` by default; set `DLL_SQLITE_PATH` only if you want a different local file. It does not read generic `DB_*` environment variables.
2. From `backend/`, create and activate a virtual environment, install the requirements, and apply migrations:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python manage.py migrate
   python manage.py seed_demo
   python manage.py createsuperuser
   ```

3. In Django Admin, create an ordinary user for each parking staff member and set their profile role to `Parking Personnel`. The initial administrator created with `createsuperuser` has the Administrator role.
4. Start the API from `backend/` with `python manage.py runserver`.
5. In a second terminal, copy `frontend/.env.example` to `frontend/.env`, then start the UI:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The public dashboard is available at `http://localhost:5173/`; personnel sign in at `/login`. Django Admin is at `http://localhost:8000/admin/`. Never use demo data as operational occupancy data.

## Cloudflare Pages deployment

The frontend can be deployed as a static Vite site on Cloudflare Pages. The Pages Function under `frontend/functions/` proxies `/api` requests to a separately hosted Django backend, so browser session and CSRF cookies stay on the Pages site origin.

1. Push this DLL project to its own Git repository. Do not include `.env` files or SQLite database files; `.gitignore` excludes them.
2. In Cloudflare, create a Pages project connected to that repository. Set the project root to `frontend`, build command to `npm run build`, and output directory to `dist`.
3. In Pages project settings, add the `API_ORIGIN` environment variable for both Production and Preview, with the HTTPS origin of the deployed Django API, for example `https://dll-parking-api.example.com`. Enter only the origin, with no `/api` path. The API service must be reachable over HTTPS.
4. Configure the Django backend with a new strong `DJANGO_SECRET_KEY`, `DJANGO_DEBUG=false`, `DJANGO_ALLOWED_HOSTS` containing the backend API hostname, and `DJANGO_CSRF_TRUSTED_ORIGINS` containing the Pages site origin (for example `https://dll-parking.pages.dev`). Set these in the backend host's environment, not in this repository. The frontend does not need a production `VITE_API_URL`; its default is `/api`.
5. Use an isolated DLL database for deployment. The Django backend currently uses SQLite and needs durable storage for its database file. Choose a backend host with persistent disk, or arrange a supported persistent database separately; Cloudflare Pages does not host Django or preserve SQLite files. Do not point this project at any other project's database.
6. Apply the DLL project's migrations and create its administrator on the backend host using that host's deployment procedure. Keep `backend/db.sqlite3` local and out of the deployment repository.

For local development, run Django at `127.0.0.1:8000` and Vite at `localhost:5173`; Vite forwards `/api` to Django. In Cloudflare Pages, the Pages Function forwards those same paths to `API_ORIGIN`. `_routes.json` limits Function execution to `/api` paths so static assets continue to be served directly.

The Django Admin interface remains on the backend host's `/admin/` URL; the Pages proxy is only for `/api` endpoints. Before opening the site to users, set the production and preview origins correctly and confirm login, logout, CSRF-protected updates, signup, and public parking views against the deployed isolated DLL backend.

## Verification

Run backend checks and tests with SQLite:

```powershell
cd backend
python manage.py check
python manage.py test
```

The application and test suite use SQLite. Build the frontend with `cd frontend; npm run build`.

## API overview

Public endpoints: `GET /api/dashboard/summary/`, `GET /api/parking-areas/`, `GET /api/parking-areas/{id}/slots/`, and `GET /api/parking-slots/`. Authentication uses Django sessions and CSRF protection at `/api/auth/csrf/`, `/api/auth/login/`, `/api/auth/me/`, and `/api/auth/logout/`. Status updates, vehicle records, reports, event settings, and audit logs require the appropriate personnel or administrator role. The frontend polls public occupancy data every five seconds.

## Known design gaps

The supplied finalized exports do not show Reports, About, or Entry / Exit pages, nor a Rear Faculty layout. The backend exposes real report endpoints and the personnel UI includes an entry/exit workflow following the existing shell, but there is no source design to compare those screens against. Rear Faculty remains “Capacity pending”; no capacity or slots are fabricated.
