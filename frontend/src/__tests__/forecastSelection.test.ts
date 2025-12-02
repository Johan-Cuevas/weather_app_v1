/**
 * Unit tests for the forecastSelection module.
 * Tests the Current-Day Overlap Algorithm as defined in spec.
 * 
 * @see specs/003-auto-select-day-weather/spec.md
 */

import {
  parseLocationLocalTime,
  getLocationLocalDate,
  calculateDayOverlap,
  selectCurrentDayForecast,
  findForecastDayIndex,
  generateSearchContextId,
  createAutoSelectedState,
  createUserSelectedState,
  isSelectionValidForContext,
  SelectedDayState,
} from '@/lib/forecastSelection';
import { DailyForecast } from '@/lib/api';

// Helper to create a minimal DailyForecast for testing
function createForecastDay(date: string, isPartial = false): DailyForecast {
  return {
    date,
    sunrise: '06:00 AM',
    sunset: '06:00 PM',
    isPartial,
    hours: [],
  };
}

describe('parseLocationLocalTime', () => {
  it('parses a standard localtime string with two-digit hour', () => {
    const result = parseLocationLocalTime('2025-11-29 14:30');
    expect(result.getUTCFullYear()).toBe(2025);
    expect(result.getUTCMonth()).toBe(10); // November is 10 (0-indexed)
    expect(result.getUTCDate()).toBe(29);
    expect(result.getUTCHours()).toBe(14);
    expect(result.getUTCMinutes()).toBe(30);
  });

  it('parses a localtime string with single-digit hour', () => {
    const result = parseLocationLocalTime('2025-11-29 9:05');
    expect(result.getUTCHours()).toBe(9);
    expect(result.getUTCMinutes()).toBe(5);
  });

  it('handles midnight', () => {
    const result = parseLocationLocalTime('2025-11-29 00:00');
    expect(result.getUTCHours()).toBe(0);
    expect(result.getUTCMinutes()).toBe(0);
  });

  it('handles missing time part gracefully', () => {
    const result = parseLocationLocalTime('2025-11-29');
    expect(result.getUTCHours()).toBe(0);
    expect(result.getUTCMinutes()).toBe(0);
  });
});

describe('getLocationLocalDate', () => {
  it('extracts the date part from a localtime string', () => {
    expect(getLocationLocalDate('2025-11-29 14:30')).toBe('2025-11-29');
  });

  it('handles date-only strings', () => {
    expect(getLocationLocalDate('2025-11-29')).toBe('2025-11-29');
  });
});

describe('calculateDayOverlap', () => {
  it('returns 24 hours for matching dates', () => {
    expect(calculateDayOverlap('2025-11-29', '2025-11-29')).toBe(24);
  });

  it('returns 0 hours for non-matching dates', () => {
    expect(calculateDayOverlap('2025-11-29', '2025-11-28')).toBe(0);
    expect(calculateDayOverlap('2025-11-29', '2025-11-30')).toBe(0);
  });
});

describe('selectCurrentDayForecast', () => {
  describe('basic selection', () => {
    it('returns null for empty forecast array', () => {
      const result = selectCurrentDayForecast([], '2025-11-29 14:30');
      expect(result).toBeNull();
    });

    it('returns null for null/undefined forecast array', () => {
      expect(selectCurrentDayForecast(null as unknown as DailyForecast[], '2025-11-29 14:30')).toBeNull();
      expect(selectCurrentDayForecast(undefined as unknown as DailyForecast[], '2025-11-29 14:30')).toBeNull();
    });

    it('selects the day matching the current local date', () => {
      const days = [
        createForecastDay('2025-11-28'),
        createForecastDay('2025-11-29'),
        createForecastDay('2025-11-30'),
      ];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      expect(result?.date).toBe('2025-11-29');
    });

    it('selects the first day when only one day exists', () => {
      const days = [createForecastDay('2025-11-29')];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      expect(result?.date).toBe('2025-11-29');
    });
  });

  describe('FR-005: fallback to first available day', () => {
    it('selects the first day when current date has no match', () => {
      const days = [
        createForecastDay('2025-11-30'),
        createForecastDay('2025-12-01'),
      ];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      expect(result?.date).toBe('2025-11-30');
    });

    it('selects the chronologically earliest day when none match', () => {
      const days = [
        createForecastDay('2025-12-02'),
        createForecastDay('2025-12-01'),
        createForecastDay('2025-12-03'),
      ];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      // Should pick 2025-12-01 as it's the earliest
      expect(result?.date).toBe('2025-12-01');
    });
  });

  describe('FR-008: tie-breaking by earliest start time', () => {
    it('prefers earlier day when multiple days have same overlap', () => {
      // When both days fully overlap (same date), which shouldn't happen
      // in practice, but if we had partial overlaps, earlier wins
      const days = [
        createForecastDay('2025-11-29'),
        createForecastDay('2025-11-29'), // duplicate date
      ];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      expect(result?.date).toBe('2025-11-29');
    });
  });

  describe('timezone handling (FR-006)', () => {
    it('uses location local date for selection', () => {
      // Simulating a location where local date is different
      const days = [
        createForecastDay('2025-11-28'),
        createForecastDay('2025-11-29'),
      ];
      
      // If location's local time is Nov 28 (even if user's browser is Nov 29)
      const result = selectCurrentDayForecast(days, '2025-11-28 23:30');
      expect(result?.date).toBe('2025-11-28');
    });
  });

  describe('partial data handling', () => {
    it('selects a partial day if it matches current date', () => {
      const days = [
        createForecastDay('2025-11-29', true), // partial
      ];
      
      const result = selectCurrentDayForecast(days, '2025-11-29 14:30');
      expect(result?.date).toBe('2025-11-29');
      expect(result?.isPartial).toBe(true);
    });
  });
});

describe('findForecastDayIndex', () => {
  it('returns the correct index for an existing day', () => {
    const days = [
      createForecastDay('2025-11-28'),
      createForecastDay('2025-11-29'),
      createForecastDay('2025-11-30'),
    ];
    
    expect(findForecastDayIndex(days, '2025-11-28')).toBe(0);
    expect(findForecastDayIndex(days, '2025-11-29')).toBe(1);
    expect(findForecastDayIndex(days, '2025-11-30')).toBe(2);
  });

  it('returns -1 for a non-existing day', () => {
    const days = [createForecastDay('2025-11-29')];
    
    expect(findForecastDayIndex(days, '2025-11-28')).toBe(-1);
  });

  it('returns -1 for empty array', () => {
    expect(findForecastDayIndex([], '2025-11-29')).toBe(-1);
  });
});

describe('generateSearchContextId', () => {
  it('generates unique IDs', () => {
    const id1 = generateSearchContextId();
    const id2 = generateSearchContextId();
    const id3 = generateSearchContextId();
    
    expect(id1).not.toBe(id2);
    expect(id2).not.toBe(id3);
    expect(id1).not.toBe(id3);
  });

  it('generates IDs with expected prefix', () => {
    const id = generateSearchContextId();
    expect(id).toMatch(/^search-\d+-\d+$/);
  });
});

describe('createAutoSelectedState', () => {
  it('creates a state with auto source', () => {
    const state = createAutoSelectedState('ctx-1', '2025-11-29');
    
    expect(state.searchContextId).toBe('ctx-1');
    expect(state.selectedDayId).toBe('2025-11-29');
    expect(state.selectionSource).toBe('auto');
    expect(state.selectedAt).toBeDefined();
  });

  it('sets selectedAt to current time', () => {
    const before = new Date().toISOString();
    const state = createAutoSelectedState('ctx-1', '2025-11-29');
    const after = new Date().toISOString();
    
    expect(state.selectedAt >= before).toBe(true);
    expect(state.selectedAt <= after).toBe(true);
  });
});

describe('createUserSelectedState', () => {
  it('creates a state with user source', () => {
    const state = createUserSelectedState('ctx-1', '2025-11-29');
    
    expect(state.searchContextId).toBe('ctx-1');
    expect(state.selectedDayId).toBe('2025-11-29');
    expect(state.selectionSource).toBe('user');
    expect(state.selectedAt).toBeDefined();
  });
});

describe('isSelectionValidForContext', () => {
  it('returns true when context matches', () => {
    const state: SelectedDayState = {
      searchContextId: 'ctx-1',
      selectedDayId: '2025-11-29',
      selectionSource: 'auto',
      selectedAt: new Date().toISOString(),
    };
    
    expect(isSelectionValidForContext(state, 'ctx-1')).toBe(true);
  });

  it('returns false when context does not match', () => {
    const state: SelectedDayState = {
      searchContextId: 'ctx-1',
      selectedDayId: '2025-11-29',
      selectionSource: 'auto',
      selectedAt: new Date().toISOString(),
    };
    
    expect(isSelectionValidForContext(state, 'ctx-2')).toBe(false);
  });

  it('returns false for null state', () => {
    expect(isSelectionValidForContext(null, 'ctx-1')).toBe(false);
  });
});
