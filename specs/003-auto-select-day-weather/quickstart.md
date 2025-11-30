# Quickstart: Auto-select Current Day Weather

## Purpose

This quickstart explains how to exercise and validate the Auto-select Current Day Weather feature end-to-end.

## Prerequisites

- Backend `weather-proxy` service running.
- Frontend Next.js app running.
- WeatherAPI credentials configured as per project README.

## Steps

1. Open the weather search page in the browser (e.g., `/weather-search`).
2. Enter a valid city name (e.g., "London") and submit the search.
3. Verify that:
   - Current conditions are displayed for the searched location.
   - The multi-day forecast is visible.
   - One day is clearly highlighted/marked as selected automatically.
4. Confirm that the selected day corresponds to the searched location's current calendar day (check the date label).
5. Click/tap another day in the forecast list.
6. Verify that:
   - The clicked day becomes the selected day.
   - The details panel updates to match the newly selected day.
   - The selection does not jump back to the current day unless you perform a new search.
7. Trigger another search for a different city.
8. Verify that:
   - Auto-selection is applied for the new city based on its local current day.
   - Any prior manual selection does not leak into the new search context.

## Edge Case Validation

- Test with a location near a date boundary (e.g., timezones far from your own) to ensure the selected day matches the location's current day.
- If you can simulate or mock partial forecast data, confirm that the first available forecast day is selected when the current day cannot be resolved.
- Use browser dev tools or automated tests to ensure that only the latest search response affects the current selection.

## Related Documents

- Spec: `specs/003-auto-select-day-weather/spec.md`
- Plan: `specs/003-auto-select-day-weather/plan.md`
- Research: `specs/003-auto-select-day-weather/research.md`
- Data Model: `specs/003-auto-select-day-weather/data-model.md`
