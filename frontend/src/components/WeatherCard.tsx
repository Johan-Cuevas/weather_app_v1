import React from 'react';
import { WeatherResult } from '@/lib/api';
import { TemperatureUnit, convertTemperature, formatTemperature } from '@/lib/userPreferences';

interface WeatherCardProps {
  weather: WeatherResult;
  displayUnit: TemperatureUnit;
}

/**
 * WeatherCard component displays the weather result.
 */
export function WeatherCard({ weather, displayUnit }: WeatherCardProps) {
  // Convert temperature if needed
  const displayTemp = convertTemperature(
    weather.temperature,
    weather.temperatureUnit as TemperatureUnit,
    displayUnit
  );
  
  // Format location with region/country if available
  const locationParts = [weather.locationName];
  if (weather.region) {
    locationParts.push(weather.region);
  }
  if (weather.country) {
    locationParts.push(weather.country);
  }
  const fullLocation = locationParts.join(', ');

  return (
    <div className="weather-card" role="region" aria-label="Weather result">
      <div className="weather-card-header">
        <h2 className="location-name">{fullLocation}</h2>
      </div>
      
      <div className="weather-card-body">
        <div className="weather-main">
          {weather.conditionIcon && (
            <img
              src={weather.conditionIcon}
              alt={weather.conditionText}
              className="weather-icon"
              width={64}
              height={64}
            />
          )}
          <div className="temperature">
            {formatTemperature(displayTemp, displayUnit)}
          </div>
        </div>
        
        <div className="condition-text">
          {weather.conditionText}
        </div>
      </div>
      
      <div className="weather-card-footer">
        <span className="retrieved-at">
          Updated: {new Date(weather.retrievedAt).toLocaleTimeString()}
        </span>
      </div>
      
      <style jsx>{`
        .weather-card {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 16px;
          padding: 24px;
          color: white;
          box-shadow: 0 10px 40px rgba(102, 126, 234, 0.4);
          max-width: 400px;
          margin: 0 auto;
        }
        
        .weather-card-header {
          margin-bottom: 16px;
        }
        
        .location-name {
          margin: 0;
          font-size: 1.5rem;
          font-weight: 600;
        }
        
        .weather-card-body {
          text-align: center;
          padding: 16px 0;
        }
        
        .weather-main {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          margin-bottom: 16px;
        }
        
        .weather-icon {
          width: 64px;
          height: 64px;
        }
        
        .temperature {
          font-size: 3rem;
          font-weight: 700;
        }
        
        .condition-text {
          font-size: 1.25rem;
          opacity: 0.9;
        }
        
        .weather-card-footer {
          margin-top: 16px;
          padding-top: 16px;
          border-top: 1px solid rgba(255, 255, 255, 0.2);
          font-size: 0.875rem;
          opacity: 0.7;
        }
        
        .retrieved-at {
          display: block;
          text-align: center;
        }
      `}</style>
    </div>
  );
}

export default WeatherCard;
