## Data Model: Multi-day Hourly Weather View

### Entities

#### Location

- `name`: string — City name or query string resolved by WeatherAPI.
- `region`: string — Region/state (if provided by WeatherAPI).
- `country`: string — Country name.
- `tzId`: string — Time zone identifier (e.g., `America/Chicago`).

#### DailyForecast

- `date`: string — ISO local date for the location (e.g., `2025-11-28`).
- `sunrise`: string — Local sunrise time for this date (e.g., `07:08 AM`).
- `sunset`: string — Local sunset time for this date (e.g., `05:21 PM`).
- `hours`: `HourlyForecast[]` — List of hourly entries for this calendar day.
- `isPartial`: boolean — Flag indicating that some expected hours are missing for this day.

#### HourlyForecast

- `time`: string — Local date/time for the hour (e.g., `2025-11-28T13:00:00` or provider format).
- `condition`: string — Summary text (e.g., `Clear`, `Light rain`).
- `iconUrl`: string — Optional WeatherAPI icon URL (if surfaced in UI).
- `temperature`: number — Temperature (or feels-like, matching whatever the existing app uses today, in the same units) so the new view stays consistent with the current weather display.
- `uvIndex`: number — UV index value for the hour.
- `windMph`: number — Wind speed in miles per hour.
- `chanceOfRain`: number — Chance of rain (0–100 inclusive).

### Relationships

- A `Location` has 1–3 associated `DailyForecast` entries for this feature.
- Each `DailyForecast` belongs to exactly one `Location` and contains 1–24 `HourlyForecast` entries.

### Mapping from WeatherAPI

- `Location` maps from `location.{name,region,country,tz_id}`.
- `DailyForecast.date` maps from `forecast.forecastday[].date`.
- `DailyForecast.sunrise` / `sunset` map from `forecast.forecastday[].astro.{sunrise,sunset}`.
- `HourlyForecast.time` maps from `forecast.forecastday[].hour[].time`.
- `HourlyForecast.condition` and `iconUrl` map from `hour[].condition.{text,icon}`.
- `HourlyForecast.temperature` maps from `hour[].temp_f` or `temp_c` depending on existing app units (follow current app convention).
- `HourlyForecast.uvIndex` maps from `hour[].uv`.
- `HourlyForecast.windMph` maps from `hour[].wind_mph`.
- `HourlyForecast.chanceOfRain` maps from `hour[].chance_of_rain` (or equivalent) and MUST be clamped to `[0,100]` before returning to clients.

### Validation Rules

- `chanceOfRain` MUST be normalized to an integer or bounded numeric value between 0 and 100 inclusive (FR-010).
- Daily groupings MUST be based on the provider’s `date` field to ensure correct local calendar boundaries (FR-011).
- When computing `isPartial`, treat any day with fewer than 24 hourly entries (for historical reasons or near-boundary days) as partial so that the UI can show a notice.
- “A day is considered partial if WeatherAPI returns fewer than 24 forecast hour entries for that forecastday.date (regardless of how many past hours have already elapsed for ‘today’).”
