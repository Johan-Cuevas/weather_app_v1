/**
 * Forecast selection logic for auto-selecting the current day.
 * Implements the Current-Day Overlap Algorithm as defined in spec.
 * 
 * @see specs/003-auto-select-day-weather/spec.md
 * @see specs/003-auto-select-day-weather/research.md
 */

import { DailyForecast, Location } from './api';

/**
 * Represents the source of a selection - auto vs user.
 */
export type SelectionSource = 'auto' | 'user';

/**
 * Represents the state of which forecast day is currently selected.
 */
export interface SelectedDayState {
  /** Identifier for the search context that produced this selection */
  searchContextId: string;
  /** The date string of the selected forecast day (YYYY-MM-DD) */
  selectedDayId: string;
  /** Whether selection was automatic or manual */
  selectionSource: SelectionSource;
  /** Timestamp when selection was last changed */
  selectedAt: string;
}

/**
 * A helper interface for computing overlap between a forecast day and the current day.
 */
interface ForecastDayWithOverlap {
  day: DailyForecast;
  overlapHours: number;
  startTime: Date;
}

/**
 * Parse a location's local time from the API response.
 * WeatherAPI provides location.localtime in format "YYYY-MM-DD HH:mm"
 * 
 * @param localtime - The localtime string from WeatherAPI location
 * @returns The parsed Date object representing the location's local time
 */
export function parseLocationLocalTime(localtime: string): Date {
  // WeatherAPI returns localtime as "YYYY-MM-DD HH:mm" or "YYYY-MM-DD H:mm"
  // We parse it as-is since it represents the location's local time
  const [datePart, timePart] = localtime.split(' ');
  const [year, month, day] = datePart.split('-').map(Number);
  const [hours, minutes] = (timePart || '00:00').split(':').map(Number);
  
  // Create a date object representing this local time
  // We use UTC to avoid browser timezone interference, treating the values as local
  return new Date(Date.UTC(year, month - 1, day, hours, minutes, 0, 0));
}

/**
 * Extract the calendar date (YYYY-MM-DD) from a location's local time.
 * 
 * @param localtime - The localtime string from WeatherAPI location
 * @returns The date string in YYYY-MM-DD format
 */
export function getLocationLocalDate(localtime: string): string {
  const [datePart] = localtime.split(' ');
  return datePart;
}

/**
 * Calculate the overlap in hours between a forecast day and the current calendar day.
 * 
 * The current calendar day is defined as midnight to midnight (00:00 to 24:00).
 * Each forecast day covers its entire date (00:00 to 24:00).
 * 
 * For WeatherAPI, each day in the forecast represents a full calendar day,
 * so overlap is either 24 hours (same day) or 0 hours (different day).
 * 
 * @param forecastDate - The forecast day's date (YYYY-MM-DD)
 * @param currentLocalDate - The location's current local date (YYYY-MM-DD)
 * @returns Number of overlapping hours (0 or 24 for daily forecasts)
 */
export function calculateDayOverlap(forecastDate: string, currentLocalDate: string): number {
  // For WeatherAPI daily forecasts, each day represents a full 24-hour period
  // If the dates match, they fully overlap (24 hours)
  // If they don't match, there's no overlap (0 hours)
  return forecastDate === currentLocalDate ? 24 : 0;
}

/**
 * Select the best forecast day based on the Current-Day Overlap Algorithm.
 * 
 * Algorithm:
 * 1. Convert dates to the location's local timezone (already done by API)
 * 2. Compute overlap between each forecast entry's date and the current calendar day
 * 3. Select the entry with the largest positive overlap
 * 4. If tie, select the entry with the earliest start time (earliest date)
 * 5. If no entry has positive overlap, fall back to the first available forecast day
 * 
 * @param forecastDays - Array of forecast days from the API
 * @param locationLocaltime - The location's current local time from WeatherAPI
 * @returns The selected forecast day, or null if no days available
 */
export function selectCurrentDayForecast(
  forecastDays: DailyForecast[],
  locationLocaltime: string
): DailyForecast | null {
  if (!forecastDays || forecastDays.length === 0) {
    return null;
  }

  const currentLocalDate = getLocationLocalDate(locationLocaltime);

  // Calculate overlap for each forecast day
  const daysWithOverlap: ForecastDayWithOverlap[] = forecastDays.map(day => ({
    day,
    overlapHours: calculateDayOverlap(day.date, currentLocalDate),
    startTime: new Date(day.date + 'T00:00:00'),
  }));

  // Find days with positive overlap
  const daysWithPositiveOverlap = daysWithOverlap.filter(d => d.overlapHours > 0);

  if (daysWithPositiveOverlap.length > 0) {
    // Sort by overlap (descending), then by start time (ascending) for tie-breaking
    daysWithPositiveOverlap.sort((a, b) => {
      if (b.overlapHours !== a.overlapHours) {
        return b.overlapHours - a.overlapHours;
      }
      return a.startTime.getTime() - b.startTime.getTime();
    });

    return daysWithPositiveOverlap[0].day;
  }

  // FR-005: Fall back to the chronologically earliest available forecast day
  daysWithOverlap.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  return daysWithOverlap[0].day;
}

/**
 * Find the index of a forecast day by its date.
 * 
 * @param forecastDays - Array of forecast days
 * @param date - The date string to find (YYYY-MM-DD)
 * @returns The index of the matching day, or -1 if not found
 */
export function findForecastDayIndex(forecastDays: DailyForecast[], date: string): number {
  return forecastDays.findIndex(day => day.date === date);
}

/**
 * Generate a unique search context ID.
 * Uses a monotonically increasing counter combined with timestamp for uniqueness.
 */
let searchContextCounter = 0;
export function generateSearchContextId(): string {
  searchContextCounter += 1;
  return `search-${Date.now()}-${searchContextCounter}`;
}

/**
 * Create a new SelectedDayState for auto-selection.
 * 
 * @param searchContextId - The unique identifier for the search context
 * @param selectedDayId - The date of the selected forecast day
 * @returns A new SelectedDayState with selectionSource='auto'
 */
export function createAutoSelectedState(
  searchContextId: string,
  selectedDayId: string
): SelectedDayState {
  return {
    searchContextId,
    selectedDayId,
    selectionSource: 'auto',
    selectedAt: new Date().toISOString(),
  };
}

/**
 * Create a new SelectedDayState for user selection.
 * 
 * @param searchContextId - The unique identifier for the search context
 * @param selectedDayId - The date of the selected forecast day
 * @returns A new SelectedDayState with selectionSource='user'
 */
export function createUserSelectedState(
  searchContextId: string,
  selectedDayId: string
): SelectedDayState {
  return {
    searchContextId,
    selectedDayId,
    selectionSource: 'user',
    selectedAt: new Date().toISOString(),
  };
}

/**
 * Check if a selection state is still valid for a given search context.
 * 
 * @param state - The current selection state
 * @param searchContextId - The current search context ID
 * @returns True if the state belongs to the current search context
 */
export function isSelectionValidForContext(
  state: SelectedDayState | null,
  searchContextId: string
): boolean {
  return state !== null && state.searchContextId === searchContextId;
}
