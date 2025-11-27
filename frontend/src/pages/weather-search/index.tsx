'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import { fetchWeather, validateInput, normalizeInput, WeatherResult, ApiError } from '@/lib/api';
import { 
  TemperatureUnit, 
  loadPreferences, 
  setTemperatureUnit as saveTemperatureUnit 
} from '@/lib/userPreferences';
import WeatherCard from '@/components/WeatherCard';
import ErrorBanner from '@/components/ErrorBanner';
import UnitToggle from '@/components/UnitToggle';

type PageState = 'idle' | 'loading' | 'success' | 'error';

export default function WeatherSearchPage() {
  const [query, setQuery] = useState('');
  const [state, setState] = useState<PageState>('idle');
  const [weather, setWeather] = useState<WeatherResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [temperatureUnit, setTemperatureUnit] = useState<TemperatureUnit>('C');
  
  // Load user preferences on mount
  useEffect(() => {
    const preferences = loadPreferences();
    setTemperatureUnit(preferences.temperatureUnit);
  }, []);
  
  // Handle unit change
  const handleUnitChange = (unit: TemperatureUnit) => {
    setTemperatureUnit(unit);
    saveTemperatureUnit(unit);
  };
  
  // Validate input on change
  const handleInputChange = (value: string) => {
    setQuery(value);
    
    // Clear validation error when user starts typing
    if (validationError) {
      const normalized = normalizeInput(value);
      if (normalized) {
        setValidationError(null);
      }
    }
  };
  
  // Handle form submission
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    // Client-side validation
    const normalized = normalizeInput(query);
    const validationResult = validateInput(normalized);
    
    if (validationResult) {
      setValidationError(validationResult);
      return;
    }
    
    setValidationError(null);
    setState('loading');
    setError(null);
    
    const result = await fetchWeather(normalized);
    
    if (result.success) {
      setWeather(result.data);
      setState('success');
    } else {
      setError(result.error);
      setState('error');
    }
  };
  
  // Handle retry
  const handleRetry = () => {
    if (query) {
      handleSubmit({ preventDefault: () => {} } as FormEvent);
    }
  };
  
  return (
    <div className="weather-search-page">
      <header className="page-header">
        <h1>Weather Search</h1>
        <p className="subtitle">Enter a city name to see current weather conditions</p>
      </header>
      
      <main className="page-content">
        <div className="controls-row">
          <form className="search-form" onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="city-input" className="sr-only">
                City name
              </label>
              <input
                id="city-input"
                type="text"
                placeholder="Enter city name (e.g., London)"
                value={query}
                onChange={(e) => handleInputChange(e.target.value)}
                className={`city-input ${validationError ? 'has-error' : ''}`}
                disabled={state === 'loading'}
                aria-describedby={validationError ? 'input-error' : undefined}
                maxLength={200}
              />
              <button
                type="submit"
                className="search-button"
                disabled={state === 'loading'}
              >
                {state === 'loading' ? 'Searching...' : 'Search'}
              </button>
            </div>
            {validationError && (
              <p id="input-error" className="validation-error" role="alert">
                {validationError}
              </p>
            )}
          </form>
          
          <div className="unit-toggle-wrapper">
            <UnitToggle unit={temperatureUnit} onChange={handleUnitChange} />
          </div>
        </div>
        
        <div className="results-area">
          {state === 'loading' && (
            <div className="loading-indicator" role="status" aria-live="polite">
              <div className="spinner" />
              <span>Loading weather data...</span>
            </div>
          )}
          
          {state === 'success' && weather && (
            <WeatherCard weather={weather} displayUnit={temperatureUnit} />
          )}
          
          {state === 'error' && error && (
            <ErrorBanner error={error} onRetry={handleRetry} />
          )}
        </div>
      </main>
      
      <style jsx>{`
        .weather-search-page {
          min-height: 100vh;
          padding: 40px 20px;
          background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%);
        }
        
        .page-header {
          text-align: center;
          margin-bottom: 40px;
        }
        
        .page-header h1 {
          margin: 0 0 8px 0;
          font-size: 2.5rem;
          font-weight: 700;
          color: #1e293b;
        }
        
        .subtitle {
          margin: 0;
          font-size: 1.125rem;
          color: #64748b;
        }
        
        .page-content {
          max-width: 600px;
          margin: 0 auto;
        }
        
        .controls-row {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 32px;
        }
        
        .search-form {
          flex: 1;
        }
        
        .input-group {
          display: flex;
          gap: 12px;
        }
        
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
        
        .city-input {
          flex: 1;
          padding: 14px 18px;
          font-size: 1rem;
          border: 2px solid #e2e8f0;
          border-radius: 10px;
          background: white;
          transition: all 0.2s ease;
        }
        
        .city-input:focus {
          outline: none;
          border-color: #0070f3;
          box-shadow: 0 0 0 3px rgba(0, 112, 243, 0.1);
        }
        
        .city-input.has-error {
          border-color: #dc2626;
        }
        
        .city-input:disabled {
          background: #f1f5f9;
          cursor: not-allowed;
        }
        
        .search-button {
          padding: 14px 28px;
          font-size: 1rem;
          font-weight: 600;
          color: white;
          background: #0070f3;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .search-button:hover:not(:disabled) {
          background: #0051a8;
        }
        
        .search-button:focus {
          outline: 2px solid #0070f3;
          outline-offset: 2px;
        }
        
        .search-button:disabled {
          background: #94a3b8;
          cursor: not-allowed;
        }
        
        .validation-error {
          margin: 8px 0 0 0;
          font-size: 0.875rem;
          color: #dc2626;
        }
        
        .unit-toggle-wrapper {
          display: flex;
          justify-content: center;
        }
        
        .results-area {
          min-height: 200px;
        }
        
        .loading-indicator {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 40px;
          color: #64748b;
        }
        
        .spinner {
          width: 40px;
          height: 40px;
          border: 3px solid #e2e8f0;
          border-top-color: #0070f3;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        
        @media (min-width: 640px) {
          .controls-row {
            flex-direction: row;
            align-items: flex-start;
            justify-content: space-between;
          }
          
          .unit-toggle-wrapper {
            justify-content: flex-end;
          }
        }
      `}</style>
    </div>
  );
}
