## Quickstart: Multi-day Hourly Weather View

### Backend

1. **Configure WeatherAPI key**
   - Set `WEATHERAPI_KEY` (or existing key env var) in your environment or secrets manager; do **not** commit keys to the repo.
2. **Run the backend server**
   - From repo root:
     - `cd backend`
     - `go run ./cmd/weather-proxy`
3. **Hourly forecast endpoint**
   - `GET /api/weather/forecast`
   - Query parameters:
     - `city`: string — required, e.g., `dallas`.
     - `days`: integer — optional, 1–3 (defaults to 1). Values >3 are clamped to 3 and return a clear message in the response.
   - Response (simplified):
     - `location`: `Location` (name, region, country, tzId)
     - `days`: `DailyForecast[]` (date, sunrise, sunset, isPartial, hours)
     - `maxDays`: 3
     - `message`: optional clamping/info message
   - Behavior:
     - Fetches WeatherAPI `forecast.json` with `days` mapped from the validated query.
     - Maps provider fields to the `Location`, `DailyForecast`, and `HourlyForecast` models described in `data-model.md`.
     - Applies caching and error handling consistent with existing endpoints.
     - Clamps chance-of-rain values to 0–100 range.
     - Marks days with fewer than 24 hours as `isPartial=true`.
     - Provides fallback messages for missing sunrise/sunset values.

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
   - All error and information messages (invalid city, partial data, rate-limit) are surfaced via the existing ErrorBanner component for consistency with the rest of the app.
   - Times are labeled as local to the searched location (e.g., "Times shown in local time for Dallas, America/Chicago").

### Testing

#### Backend Tests
```bash
cd backend
go test ./... -v
```

Expected test coverage:
- Model tests: `ClampChanceOfRain` function
- Provider tests: Forecast mapping, clamping, partial days, missing sunrise/sunset, timezone handling
- Handler tests: Forecast success, missing city, invalid days, city not found, rate limited, days clamped
- Error tests: All error types including `location_not_found`

#### Frontend Tests
```bash
cd frontend
npm install
npm test
```

Expected test coverage:
- Day selector buttons display after successful search
- 1-day forecast fetch and render
- Chance of rain display (0% and 100%)
- Multiple day forecast display
- Clamping message display
- Partial day warning
- Error handling (location not found, rate limited)

### Quick Verification Steps

1. **Backend health check**:
   ```bash
   curl http://localhost:8080/healthz
   # Expected: {"status":"ok"}
   ```

2. **Current weather**:
   ```bash
   curl "http://localhost:8080/api/weather?q=Dallas"
   ```

3. **1-day forecast**:
   ```bash
   curl "http://localhost:8080/api/weather/forecast?city=Dallas&days=1"
   ```

4. **3-day forecast**:
   ```bash
   curl "http://localhost:8080/api/weather/forecast?city=Dallas&days=3"
   ```

5. **Clamped forecast** (request 5 days, get 3 with message):
   ```bash
   curl "http://localhost:8080/api/weather/forecast?city=Dallas&days=5"
   # Response should include: "message": "Requested 5 days, but maximum is 3 days. Showing 3 days."
   ```

6. **Invalid city**:
   ```bash
   curl "http://localhost:8080/api/weather/forecast?city=asdfghjkl&days=1"
   # Expected: 404 with city_not_found error
   ```
