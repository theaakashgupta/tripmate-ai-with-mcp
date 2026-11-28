# TripMate AI — Next.js frontend

A Next.js UI for the TripMate FastAPI backend. It replaces the built-in
`templates/index.html` UI and calls the same endpoints:
`/api/travel`, `/api/booking/approve`, `/api/booking/cancel`,
`/api/browser/status`.

## Run

Start the FastAPI backend first (see the root `README.md`), then:

```bash
cd frontend
npm install
npm run dev
```

Open **http://127.0.0.1:3000/**.

## Configuration

`next.config.mjs` proxies `/api/*` to `http://127.0.0.1:8000`, so the browser
never talks to the backend cross-origin. To point at a different backend:

```bash
BACKEND_URL=https://your-api.example.com npm run dev
```

Or call a remote backend directly from the browser (requires CORS on the API):

```bash
NEXT_PUBLIC_API_BASE_URL=https://your-api.example.com npm run dev
```

## Production

```bash
npm run build
npm start
```

## Features

- Natural-language trip form with quick prompts and Ctrl+Enter submit
- Markdown answer, copy and download as `.md`
- Booking status, task/progress timeline and receipt
- Approval gate with per-purchase or bulk approve/reject, modification
  requests, and full itinerary/weather/options review
- Booking records, cancellation requests and provider booking links
- Thread ID persisted in `localStorage` so conversations continue across reloads
