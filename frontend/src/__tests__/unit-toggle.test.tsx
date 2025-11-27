import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import UnitToggle from '@/components/UnitToggle';
import {
  loadPreferences,
  savePreferences,
  getTemperatureUnit,
  setTemperatureUnit,
  convertTemperature,
  formatTemperature,
  TemperatureUnit,
} from '@/lib/userPreferences';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('UnitToggle Component', () => {
  it('renders both C and F buttons', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="C" onChange={handleChange} />);
    
    expect(screen.getByRole('button', { name: /celsius/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /fahrenheit/i })).toBeInTheDocument();
  });

  it('shows C as active when unit is C', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="C" onChange={handleChange} />);
    
    const celsiusButton = screen.getByRole('button', { name: /celsius/i });
    expect(celsiusButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows F as active when unit is F', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="F" onChange={handleChange} />);
    
    const fahrenheitButton = screen.getByRole('button', { name: /fahrenheit/i });
    expect(fahrenheitButton).toHaveAttribute('aria-pressed', 'true');
  });

  it('calls onChange with C when C button is clicked', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="F" onChange={handleChange} />);
    
    fireEvent.click(screen.getByRole('button', { name: /celsius/i }));
    expect(handleChange).toHaveBeenCalledWith('C');
  });

  it('calls onChange with F when F button is clicked', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="C" onChange={handleChange} />);
    
    fireEvent.click(screen.getByRole('button', { name: /fahrenheit/i }));
    expect(handleChange).toHaveBeenCalledWith('F');
  });

  it('has correct accessibility attributes', () => {
    const handleChange = jest.fn();
    render(<UnitToggle unit="C" onChange={handleChange} />);
    
    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('aria-label', 'Temperature unit');
  });
});

describe('localStorage Persistence', () => {
  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
  });

  it('loadPreferences returns default C when no preference stored', () => {
    localStorageMock.getItem.mockReturnValue(null);
    
    const prefs = loadPreferences();
    expect(prefs.temperatureUnit).toBe('C');
  });

  it('loadPreferences returns stored preference', () => {
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ temperatureUnit: 'F' }));
    
    const prefs = loadPreferences();
    expect(prefs.temperatureUnit).toBe('F');
  });

  it('loadPreferences returns default on invalid JSON', () => {
    localStorageMock.getItem.mockReturnValue('invalid json');
    
    const prefs = loadPreferences();
    expect(prefs.temperatureUnit).toBe('C');
  });

  it('loadPreferences returns default on invalid temperatureUnit', () => {
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ temperatureUnit: 'X' }));
    
    const prefs = loadPreferences();
    expect(prefs.temperatureUnit).toBe('C');
  });

  it('savePreferences stores to localStorage', () => {
    savePreferences({ temperatureUnit: 'F' });
    
    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'weather-preferences',
      JSON.stringify({ temperatureUnit: 'F' })
    );
  });

  it('getTemperatureUnit returns current unit', () => {
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ temperatureUnit: 'F' }));
    
    expect(getTemperatureUnit()).toBe('F');
  });

  it('setTemperatureUnit saves unit to localStorage', () => {
    localStorageMock.getItem.mockReturnValue(JSON.stringify({ temperatureUnit: 'C' }));
    
    setTemperatureUnit('F');
    
    expect(localStorageMock.setItem).toHaveBeenCalled();
    const savedValue = JSON.parse(localStorageMock.setItem.mock.calls[0][1]);
    expect(savedValue.temperatureUnit).toBe('F');
  });
});

describe('Temperature Conversion', () => {
  it('returns same value when units match', () => {
    expect(convertTemperature(20, 'C', 'C')).toBe(20);
    expect(convertTemperature(68, 'F', 'F')).toBe(68);
  });

  it('converts Celsius to Fahrenheit correctly', () => {
    expect(convertTemperature(0, 'C', 'F')).toBe(32);
    expect(convertTemperature(100, 'C', 'F')).toBe(212);
    expect(convertTemperature(20, 'C', 'F')).toBe(68);
    expect(convertTemperature(-40, 'C', 'F')).toBe(-40); // -40 is the same in both
  });

  it('converts Fahrenheit to Celsius correctly', () => {
    expect(convertTemperature(32, 'F', 'C')).toBe(0);
    expect(convertTemperature(212, 'F', 'C')).toBe(100);
    expect(convertTemperature(68, 'F', 'C')).toBe(20);
    expect(convertTemperature(-40, 'F', 'C')).toBe(-40);
  });
});

describe('Temperature Formatting', () => {
  it('formats temperature with correct unit symbol', () => {
    expect(formatTemperature(20, 'C')).toBe('20°C');
    expect(formatTemperature(68, 'F')).toBe('68°F');
  });

  it('rounds to one decimal place', () => {
    expect(formatTemperature(20.12, 'C')).toBe('20.1°C');
    expect(formatTemperature(20.18, 'C')).toBe('20.2°C');
    expect(formatTemperature(20.55, 'C')).toBe('20.6°C');
  });

  it('handles negative temperatures', () => {
    expect(formatTemperature(-10.5, 'C')).toBe('-10.5°C');
    expect(formatTemperature(-4, 'F')).toBe('-4°F');
  });
});
