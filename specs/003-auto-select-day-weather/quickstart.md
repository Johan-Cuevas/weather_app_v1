# Quickstart: Auto-select Current Day Weather

## Purpose

This quickstart explains how to exercise and validate the Auto-select Current Day Weather feature end-to-end.

## Prerequisites

- Backend `weather-proxy` service running (`cd backend && go run cmd/weather-proxy/main.go`).
- Frontend Next.js app running (`cd frontend && npm run dev`).
- WeatherAPI credentials configured as per project README (`WEATHERAPI_KEY` env var).

## Steps

1. Open the weather search page in the browser at `http://localhost:3000/weather-search`.
2. Enter a valid city name (e.g., "London") and submit the search.
3. Verify that:
   - Current conditions are displayed for the searched location.
   - Click "Today", "2 Days", or "3 Days" to load the multi-day forecast.
4. Once the forecast loads, verify that:
   - One day is clearly highlighted with a blue border and checkmark (✓) indicator.
   - The selected day corresponds to the searched location's current calendar day.
   - The selected card has `aria-selected="true"` attribute for accessibility.
5. Click/tap another day in the forecast list.
6. Verify that:
   - The clicked day becomes the selected day (blue border and checkmark move).
   - The selection does not jump back to the current day.
7. Toggle temperature unit (C/F).
8. Verify that:
   - Your manual selection is preserved after the unit change.
9. Trigger another search for a different city.
10. Verify that:
    - The forecast resets and auto-selection is applied for the new city.
    - Any prior manual selection does not leak into the new search context.

## Edge Case Validation

- **Timezone handling**: Test with a location like "Tokyo" or "Sydney" (timezones far from your own) to ensure the selected day matches the location's current day, not your local day.
- **Fallback selection**: If you can simulate or mock partial forecast data (e.g., forecast starting from tomorrow), confirm that the first available forecast day is selected when the current day cannot be resolved.
- **Race conditions**: Use browser dev tools to throttle network and trigger multiple quick searches. Verify that only the latest search response affects the current selection.

## Running Tests

Run the full test suite to validate the implementation:

```bash
cd frontend
npm test
```

Expected: All 74 tests pass, including:
- Auto-select current day forecast tests
- Manual selection preservation tests
- Fallback logic for missing/partial data tests
- Race condition handling tests

## Implementation Details

### Files Changed

- `frontend/src/lib/forecastSelection.ts` - New file with selection logic and helpers
- `frontend/src/lib/api.ts` - Added `localtime` to Location interface
- `frontend/src/pages/weather-search/index.tsx` - Added selection state and auto-select behavior
- `frontend/src/components/WeatherDayForecast.tsx` - Added `isSelected` and `onSelect` props with visual styling
- `frontend/src/__tests__/forecastSelection.test.ts` - New unit tests for selection algorithm
- `frontend/src/__tests__/weather-search.test.tsx` - Extended with auto-select integration tests

### Key Behaviors

1. **Auto-selection**: When forecast data loads, the day matching the location's current local date is automatically selected.
2. **Manual override**: Clicking any day updates the selection to that day with `selectionSource: 'user'`.
3. **Persistence**: Manual selections persist across unit toggles and other re-renders within the same search context.
4. **Reset on new search**: Starting a new city search resets selection state and re-applies auto-selection.
5. **Fallback**: When no day matches the current date, the chronologically earliest available day is selected.
6. **Race condition handling**: Only the latest search request's response triggers auto-selection.

## Related Documents

- Spec: `specs/003-auto-select-day-weather/spec.md`
- Plan: `specs/003-auto-select-day-weather/plan.md`
- Research: `specs/003-auto-select-day-weather/research.md`
- Data Model: `specs/003-auto-select-day-weather/data-model.md`
- Tasks: `specs/003-auto-select-day-weather/tasks.md`
