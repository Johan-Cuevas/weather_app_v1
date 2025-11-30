# Data Model: Auto-select Current Day Weather

## Entities

### ForecastDay

Represents a single calendar day's forecast for a location.

- `id`: string — unique identifier for the forecast day (e.g., date string or composite key).
- `date`: string — calendar date in the location's local timezone (e.g., `YYYY-MM-DD`).
- `highTemp`: number — high temperature for the day in the currently selected unit.
- `lowTemp`: number — low temperature for the day in the currently selected unit.
- `summary`: string — text summary of the conditions for the day.
- `icon`: string — identifier or URL for the condition icon.
- `timeRangeStart`: string — ISO8601 timestamp representing the start of the day interval (local).
- `timeRangeEnd`: string — ISO8601 timestamp representing the end of the day interval (local).

### SelectedDayState

Represents which forecast day is currently selected for a given search result context.

- `searchContextId`: string — identifier for the search that produced the current results.
- `locationName`: string — human-readable name of the location.
- `locationLocalDate`: string — calendar date corresponding to the location's current local day when the search completed.
- `selectedDayId`: string — `id` of the ForecastDay currently selected.
- `selectionSource`: enum("auto", "user") — indicates whether the current selection was set automatically or by user action.
- `selectedAt`: string — ISO8601 timestamp when the selection was last changed.

## Relationships

- A `searchContextId` is associated with:
  - One `SelectedDayState`.
  - One or more `ForecastDay` entries returned by the forecast API.
- `SelectedDayState.selectedDayId` MUST reference one of the `ForecastDay.id` values in the current search context.

## Validation Rules

- There MUST always be exactly one `selectedDayId` for a given active search context when forecast data is present.
- When forecast data is absent or an error occurs, `SelectedDayState` may be undefined or null; the UI MUST handle this gracefully.
- When a new search is initiated and completes successfully, a new `searchContextId` MUST be created and associated with a fresh `SelectedDayState`.
- If multiple `ForecastDay` entries overlap the `locationLocalDate` calendar day, the selected one MUST be chosen according to the overlap/earliest-start rule defined in `research.md`.

## State Transitions

1. **Search Initiated**
   - New `searchContextId` created.
   - `SelectedDayState` not yet defined.

2. **Search Succeeds with Forecast Data**
   - Determine `locationLocalDate` from WeatherAPI-provided local time.
   - Identify matching or fallback `ForecastDay`.
   - Create `SelectedDayState` with `selectionSource = "auto"` and `selectedDayId` set to identified forecast day.

3. **User Selects Another Day**
   - For the active `searchContextId`, update `SelectedDayState.selectedDayId` to the chosen `ForecastDay.id`.
   - Set `selectionSource = "user"` and update `selectedAt`.

4. **New Search Initiated**
   - Previous `searchContextId` becomes stale; its `SelectedDayState` is no longer active.
   - Repeat from step 1 for the new context.

## Notes

- This data model is conceptual and should be mapped onto existing TypeScript interfaces and Go structs where appropriate, reusing fields already present in the `Forecast` and `Location` models.
- No new persistent storage is required for this feature; `SelectedDayState` lives in-memory in the frontend (and possibly inferred from API responses on the backend if needed).
