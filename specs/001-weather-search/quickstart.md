# Quickstart — Weather Search (Local)

These instructions show how to run the minimal Weather Search frontend and backend locally for development and testing.

Prerequisites
- Node.js (v18+ recommended)
- Go (stable LTS as of 2025-11-24)
- A WeatherAPI account and key (or another provider's key) for development

Environment
- Set the `WEATHERAPI_KEY` environment variable locally. On Windows with `bash.exe`:

```bash
export WEATHERAPI_KEY="your_key_here"
```

Notes for CI / staging:
- For local development and CI pipelines, the app reads the `WEATHERAPI_KEY` environment variable.
- For staging and production, store the key in your organization's secrets manager (e.g., GitHub Actions Secrets, Azure Key Vault, AWS Secrets Manager) and inject it into the service runtime; do not commit keys to source.
- Use the repo/CI secret name `WEATHERAPI_KEY` to make the quickstart and CI scripts consistent.

Start backend (development)

```bash
# from repo root
cd backend/cmd/weather-proxy
# build
go build -o weather-proxy
# run
./weather-proxy
```

The proxy will listen on `http://localhost:8080` by default and expose `/api/weather?q=City`.

Start frontend (development)

```bash
# from repo root
cd frontend
# install deps
npm install
# run dev server
npm run dev
```

Open `http://localhost:3000/weather-search` and try searching for "London".

Notes
- The backend proxy caches identical queries for a short TTL to reduce external API calls during local testing.
- For CI or staging, ensure the `WEATHERAPI_KEY` is provided by the environment or secrets manager; never commit keys to source.
