// User preferences management with localStorage persistence

export type TemperatureUnit = 'C' | 'F';

const STORAGE_KEY = 'weather-preferences';

export interface UserPreferences {
  temperatureUnit: TemperatureUnit;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  temperatureUnit: 'C',
};

/**
 * Load user preferences from localStorage.
 * Returns default preferences if none are stored or if parsing fails.
 */
export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return DEFAULT_PREFERENCES;
    }

    const parsed = JSON.parse(stored);
    
    // Validate the parsed data
    if (parsed && (parsed.temperatureUnit === 'C' || parsed.temperatureUnit === 'F')) {
      return {
        temperatureUnit: parsed.temperatureUnit,
      };
    }
    
    return DEFAULT_PREFERENCES;
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Save user preferences to localStorage.
 */
export function savePreferences(preferences: UserPreferences): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Silently fail if localStorage is not available
    console.warn('Failed to save preferences to localStorage');
  }
}

/**
 * Get the current temperature unit preference.
 */
export function getTemperatureUnit(): TemperatureUnit {
  return loadPreferences().temperatureUnit;
}

/**
 * Set the temperature unit preference.
 */
export function setTemperatureUnit(unit: TemperatureUnit): void {
  const preferences = loadPreferences();
  preferences.temperatureUnit = unit;
  savePreferences(preferences);
}

/**
 * Convert temperature between Celsius and Fahrenheit.
 */
export function convertTemperature(
  value: number,
  fromUnit: TemperatureUnit,
  toUnit: TemperatureUnit
): number {
  if (fromUnit === toUnit) {
    return value;
  }

  if (fromUnit === 'C' && toUnit === 'F') {
    // Celsius to Fahrenheit: (C × 9/5) + 32
    return (value * 9) / 5 + 32;
  }

  // Fahrenheit to Celsius: (F - 32) × 5/9
  return ((value - 32) * 5) / 9;
}

/**
 * Format temperature with unit symbol.
 */
export function formatTemperature(value: number, unit: TemperatureUnit): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded}°${unit}`;
}
