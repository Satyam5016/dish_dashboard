# Dish Dashboard

A full-stack menu management dashboard. It displays dishes, lets an operator publish or unpublish them with an optimistic UI, stores the result in MongoDB, and reflects changes made through the API or directly in MongoDB without a page refresh.

## Tech stack

- **Frontend:** React, Vite, and Tailwind CSS
- **Backend:** Python and FastAPI
- **Database:** MongoDB Atlas (free M0 cluster)
- **Real-time:** Server-Sent Events (SSE) with two-second database polling
- **Deployment:** Vercel for the frontend and Render for the API

SSE fits this app because updates only need to travel from server to browser. It is simpler than a WebSocket connection and has automatic reconnection built into the browser's `EventSource` API.

## Project structure

```text
.
├── backend/
│   ├── database.py
│   ├── dishes.json
│   ├── main.py
│   ├── models.py
│   ├── requirements.txt
│   └── seed.py
├── frontend/
│   ├── src/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   └── package.json
├── render.yaml
└── SUBMISSION.md
```

## Run locally

### 1. Create MongoDB Atlas database

1. Create a free M0 cluster at MongoDB Atlas.
2. Under **Database Access**, create a database user.
3. Under **Network Access**, add your current IP address. For a hosted demo, allow `0.0.0.0/0` and use a strong database password because Render does not provide a stable outbound IP on the free plan.
4. Copy the Python connection string and replace its username and password placeholders.

### 2. Start the backend

Python 3.11 or newer is recommended.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env`, then seed and run the API:

```bash
python seed.py
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`. Interactive API docs are at `http://localhost:8000/docs`.

The included `backend/dishes.json` is sample data because no source JSON was included with the assignment prompt. Replace its contents with the supplied dish array if you have one, keeping the same four fields. The seed uses `dishId` upserts, so it is safe to run repeatedly.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## Environment variables

### Backend (`backend/.env`)

| Variable | Example | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster...` | Atlas connection string |
| `MONGODB_DB` | `dish_dashboard` | Database name |
| `CORS_ORIGINS` | `http://localhost:5173,https://app.vercel.app` | Comma-separated allowed frontend origins |

### Frontend (`frontend/.env`)

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL, with no `/api` suffix |

Never commit real `.env` files or an Atlas connection string.

## Seed data

`python seed.py` reads `backend/dishes.json`, validates each object with the same Pydantic model used by the API, and performs a MongoDB bulk upsert keyed by `dishId`. Existing dishes are updated; missing dishes are inserted; duplicates are not created. MongoDB also has a unique index on `dishId`.

## API documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Deployment health check |
| `GET` | `/api/dishes` | Return all dishes sorted by name |
| `PATCH` | `/api/dishes/{dishId}/toggle` | Atomically flip one dish's status |
| `PATCH` | `/api/dishes/{dishId}/status` | Set a specific status |
| `GET` | `/api/dishes/stream` | Stream dish changes as SSE events |

Set a status directly:

```bash
curl -X PATCH http://localhost:8000/api/dishes/dish-001/status \
  -H "Content-Type: application/json" \
  -d '{"isPublished": false}'
```

Each successful dish endpoint returns:

```json
{
  "dishId": "dish-001",
  "dishName": "Margherita Pizza",
  "imageUrl": "https://example.com/pizza.jpg",
  "isPublished": false
}
```

Unknown dish IDs return HTTP `404`.

## How real-time updates work

The browser opens one `EventSource` connection to `/api/dishes/stream`. The server reads MongoDB every two seconds and compares the result with that connection's previous snapshot. When a dish differs, it emits a `dish-updated` event containing the complete updated dish. The React app replaces that dish in local state.

This polling approach intentionally works on an Atlas free cluster and catches updates made through either API endpoint or directly in MongoDB. The toggle itself feels immediate because the UI changes optimistically; if the request fails, it rolls back and displays an error.

For higher traffic, this polling loop should be replaced by one shared MongoDB change-stream worker and a connection manager, so every SSE client does not create its own polling query.

## Deploy with free tiers

### MongoDB Atlas

1. Create an M0 cluster, database user, and network access rule as described above.
2. Run the seed locally against its connection string.
3. Keep the connection string ready for Render.

### Backend on Render

1. Push this repository to GitHub and create a new **Blueprint** in Render. Render detects `render.yaml`.
2. Choose the free plan if it is not already selected.
3. Set secret `MONGODB_URI` to the Atlas string.
4. Set `CORS_ORIGINS` initially to the future Vercel origin (for example, `https://dish-dashboard.vercel.app`). Multiple origins are comma-separated.
5. Deploy and confirm `https://YOUR-API.onrender.com/api/health` returns `{"status":"ok"}`.

Alternatively, create a Render Web Service manually with root directory `backend`, build command `pip install -r requirements.txt`, and start command `uvicorn main:app --host 0.0.0.0 --port $PORT`.

Render's free service may sleep when idle. The first API request and SSE connection after inactivity can therefore take longer.

### Frontend on Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`; Vercel detects Vite automatically.
3. Add `VITE_API_URL=https://YOUR-API.onrender.com`.
4. Deploy.
5. Copy the final Vercel origin into Render's `CORS_ORIGINS`, then redeploy the backend.

Both deployed URLs must use HTTPS. `frontend/vercel.json` provides the SPA fallback.

## What I would improve with more time

- Replace per-client polling with a shared MongoDB change stream and fan-out service.
- Add authentication and role-based access before allowing menu changes.
- Add create/edit/delete dish workflows, search, filters, and pagination.
- Store images in a managed media service and add image fallbacks.
- Add backend integration tests, frontend component tests, and end-to-end tests.
- Add structured logging, monitoring, rate limiting, and deployment CI.
