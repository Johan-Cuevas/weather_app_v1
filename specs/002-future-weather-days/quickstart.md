## Quickstart: Multi-day Hourly Weather View

### Backend

1. **Configure WeatherAPI key**
   - Set `WEATHERAPI_KEY` (or existing key env var) in your environment or secrets manager; do **not** commit keys to the repo.
2. **Run the backend server**
   - From repo root:
     - `cd backend`
     - `go run ./cmd/weather-proxy`
3. **Hourly forecast endpoint (proposed)**
   - `GET /api/weather/forecast`
   - Query parameters:
     - `city`: string — required, e.g., `dallas`.
     - `days`: integer — optional, 1–3 (defaults to 1). Values >3 are clamped to 3 and return a clear message in the response.
   - Response (simplified):
     - `location`: `Location`
     - `days`: `DailyForecast[]`
   - Behavior:
     - Fetches WeatherAPI `forecast.json` with `days` mapped from the validated query.
     - Maps provider fields to the `Location`, `DailyForecast`, and `HourlyForecast` models described in `data-model.md`.
     - Applies caching and error handling consistent with existing endpoints.

### Frontend

1. **Run the frontend**
   - From repo root:
     - `cd frontend`
     - `npm install` (first run only)
     - `npm run dev`
2. **Navigate to the weather search page**
   - Open `http://localhost:3000/weather-search` in a browser.
3. **Using the multi-day view**
   - Enter a city name and submit to view current conditions.
   - Use the 1/2/3-day selector beneath the current conditions card to choose the forecast length.
   - The page calls the backend hourly forecast endpoint and renders:
     - A day-by-day section (today, +1 day, +2 days as selected).
     - Within each day, a scrollable list of hourly entries showing conditions, temperature/feels-like, UV, wind mph, and chance of rain.
     - Sunrise and sunset times at the top of each day section.
   - If a city is invalid, data is partially missing, or requests are rate-limited, an error or info banner appears with guidance.
   -  All error and information messages (invalid city, partial data, rate-limit) are surfaced via the existing ErrorBanner component for consistency with the rest of the app.

### Testing

- **Backend**: Run Go tests (from `backend/`): `go test ./...` to execute provider, handler, and model tests.
- **Frontend**: Run Jest tests (from `frontend/`): `npm test` to run component and page tests, including weather search and multi-day view behavior.
