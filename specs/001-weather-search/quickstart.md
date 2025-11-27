# Quickstart — Weather Search (Local)

These instructions show how to run the minimal Weather Search frontend and backend locally for development and testing.

## Prerequisites

- **Node.js** v18+ recommended
- **Go** 1.21+ (stable LTS)
- **A WeatherAPI.com account and API key** — sign up at https://www.weatherapi.com/signup.aspx (free tier available)

## Environment Setup

Set the `WEATHERAPI_KEY` environment variable locally. On Windows with `bash.exe`:

```bash
export WEATHERAPI_KEY="your_key_here"
```

On Windows PowerShell:

```powershell
$env:WEATHERAPI_KEY = "your_key_here"
```

### Notes for CI / Staging

- For local development and CI pipelines, the app reads the `WEATHERAPI_KEY` environment variable.
- For staging and production, store the key in your organization's secrets manager (e.g., GitHub Actions Secrets, Azure Key Vault, AWS Secrets Manager) and inject it into the service runtime; do not commit keys to source.
- Use the repo/CI secret name `WEATHERAPI_KEY` to make the quickstart and CI scripts consistent.

## Start Backend (Development)

```bash
# from repo root
cd backend

# download dependencies
go mod download

# build
go build -o weather-proxy ./cmd/weather-proxy

# run (ensure WEATHERAPI_KEY is set)
./weather-proxy
```

The proxy will listen on `http://localhost:8080` by default and expose:
- `GET /api/weather?q=<city>` — Weather lookup endpoint
- `GET /healthz` — Health check endpoint (returns `{"status":"ok"}`)
- `GET /metrics` — Prometheus metrics endpoint

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `WEATHERAPI_KEY` | Yes | — | API key from WeatherAPI.com |
| `PORT` | No | `8080` | HTTP server port |

## Start Frontend (Development)

```bash
# from repo root
cd frontend

# install dependencies
npm install

# run dev server
npm run dev
```

Open `http://localhost:3000/weather-search` and try searching for "London".

### Frontend Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:8080` | Backend API URL |

## Running Tests

### Backend Tests

```bash
cd backend
go test -v ./...
```

### Frontend Tests

```bash
cd frontend
npm test
```

## Example Request

```bash
curl "http://localhost:8080/api/weather?q=London"
```

Expected response:

```json
{
  "locationName": "London",
  "temperature": 15.5,
  "temperatureUnit": "C",
  "conditionText": "Partly cloudy",
  "conditionIcon": "https://cdn.weatherapi.com/weather/64x64/day/116.png",
  "country": "United Kingdom",
  "region": "City of London, Greater London",
  "retrievedAt": "2025-11-25T15:04:05Z"
}
```

## Observability & Production Notes

### Observability

- **Prometheus Metrics**: Available at `/metrics`. Includes `http_requests_total`, `http_request_duration_seconds`, and `cache_hits_total`.
- **Structured Logging**: The backend emits JSON-formatted logs with fields: `level`, `path`, `query`, `status`, `duration_ms`, `cache`, `error_type`, `error_message`.

### Production Recommendations

- **Rate Limiting**: Default is 60 requests/minute per IP. Adjust via environment or code for your production load.
- **Cache TTL**: Default is 60 seconds. Consider adjusting based on data freshness requirements.
- **HTTPS**: Deploy behind a reverse proxy (nginx, Caddy) with TLS termination.
- **Secrets Management**: Use a secrets manager for `WEATHERAPI_KEY` in production; never commit keys to source.
- **Health Checks**: Use `/healthz` for container orchestration liveness/readiness probes.
