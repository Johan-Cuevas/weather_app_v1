import React from 'react';
import { DailyForecast, HourlyForecast, Location } from '@/lib/api';
import { TemperatureUnit, convertTemperature, formatTemperature } from '@/lib/userPreferences';

interface WeatherDayForecastProps {
  day: DailyForecast;
  location: Location;
  displayUnit: TemperatureUnit;
  /** Whether this day is currently selected */
  isSelected?: boolean;
  /** Callback when this day is clicked/selected */
  onSelect?: (date: string) => void;
}

/**
 * WeatherDayForecast component displays hourly forecast for a single day.
 */
export function WeatherDayForecast({ day, location, displayUnit, isSelected = false, onSelect }: WeatherDayForecastProps) {
  // Format the date for display
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr + 'T00:00:00');
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Handle click on the day card
  const handleClick = () => {
    if (onSelect) {
      onSelect(day.date);
    }
  };

  // Handle keyboard interaction for accessibility
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleClick();
    }
  };

  // Format hour time for display
  const formatHourTime = (timeStr: string) => {
    // Time comes as "2025-11-28 00:00" format
    const parts = timeStr.split(' ');
    if (parts.length === 2) {
      const timePart = parts[1];
      const [hours] = timePart.split(':');
      const hour = parseInt(hours, 10);
      if (hour === 0) return '12 AM';
      if (hour === 12) return '12 PM';
      if (hour < 12) return `${hour} AM`;
      return `${hour - 12} PM`;
    }
    return timeStr;
  };

  // Convert temperature based on display unit
  const getDisplayTemp = (tempC: number) => {
    const converted = convertTemperature(tempC, 'C', displayUnit);
    return formatTemperature(converted, displayUnit);
  };

  // Get UV level description
  const getUVLevel = (uv: number) => {
    if (uv <= 2) return { level: 'Low', color: '#22c55e' };
    if (uv <= 5) return { level: 'Moderate', color: '#eab308' };
    if (uv <= 7) return { level: 'High', color: '#f97316' };
    if (uv <= 10) return { level: 'Very High', color: '#ef4444' };
    return { level: 'Extreme', color: '#7c3aed' };
  };

  return (
    <div 
      className={`day-forecast ${isSelected ? 'selected' : ''}`}
      role="button"
      aria-selected={isSelected}
      aria-label={`Forecast for ${formatDate(day.date)}${isSelected ? ', selected' : ''}`}
      tabIndex={0}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <div className="day-header">
        <h3 className="day-date">
          {formatDate(day.date)}
          {isSelected && <span className="selected-indicator" aria-hidden="true"> ✓</span>}
        </h3>
        <div className="sun-times">
          <span className="sunrise">🌅 {day.sunrise}</span>
          <span className="sunset">🌇 {day.sunset}</span>
        </div>
        {day.isPartial && (
          <span className="partial-warning" role="alert">
            ⚠️ Some hours unavailable
          </span>
        )}
      </div>

      <div className="timezone-label">
        Times shown in local time for {location.name}, {location.tzId}
      </div>

      <div className="hours-container">
        {day.hours.map((hour, index) => {
          const uvInfo = getUVLevel(hour.uvIndex);
          return (
            <div key={index} className="hour-card">
              <div className="hour-time">{formatHourTime(hour.time)}</div>
              
              <div className="hour-condition">
                {hour.iconUrl && (
                  <img 
                    src={hour.iconUrl} 
                    alt={hour.condition}
                    className="condition-icon"
                    width={40}
                    height={40}
                  />
                )}
                <span className="condition-text">{hour.condition}</span>
              </div>

              <div className="hour-temp">
                <span className="temp-main">{getDisplayTemp(hour.temperature)}</span>
                <span className="temp-feels">Feels {getDisplayTemp(hour.feelsLike)}</span>
              </div>

              <div className="hour-details">
                <div className="detail-item">
                  <span className="detail-label">UV</span>
                  <span className="detail-value" style={{ color: uvInfo.color }}>
                    {hour.uvIndex} ({uvInfo.level})
                  </span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Wind</span>
                  <span className="detail-value">{hour.windMph.toFixed(1)} mph</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Rain</span>
                  <span className="detail-value">{hour.chanceOfRain}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <style jsx>{`
        .day-forecast {
          background: white;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 24px;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
          cursor: pointer;
          transition: all 0.2s ease;
          border: 2px solid transparent;
        }

        .day-forecast:hover {
          border-color: #0070f3;
          box-shadow: 0 4px 12px rgba(0, 112, 243, 0.15);
        }

        .day-forecast:focus {
          outline: none;
          border-color: #0070f3;
          box-shadow: 0 0 0 3px rgba(0, 112, 243, 0.2);
        }

        .day-forecast.selected {
          border-color: #0070f3;
          background: linear-gradient(135deg, #f0f7ff 0%, #ffffff 100%);
          box-shadow: 0 4px 16px rgba(0, 112, 243, 0.2);
        }

        .selected-indicator {
          color: #0070f3;
          font-weight: bold;
          margin-left: 8px;
        }

        .day-header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 16px;
          margin-bottom: 12px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e2e8f0;
        }

        .day-date {
          margin: 0;
          font-size: 1.25rem;
          font-weight: 600;
          color: #1e293b;
        }

        .sun-times {
          display: flex;
          gap: 16px;
          font-size: 0.875rem;
          color: #64748b;
        }

        .partial-warning {
          font-size: 0.75rem;
          color: #f59e0b;
          background: #fef3c7;
          padding: 4px 8px;
          border-radius: 4px;
        }

        .timezone-label {
          font-size: 0.75rem;
          color: #94a3b8;
          margin-bottom: 16px;
          font-style: italic;
        }

        .hours-container {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          padding-bottom: 8px;
          -webkit-overflow-scrolling: touch;
        }

        .hour-card {
          flex: 0 0 auto;
          min-width: 120px;
          background: #f8fafc;
          border-radius: 8px;
          padding: 12px;
          text-align: center;
        }

        .hour-time {
          font-size: 0.875rem;
          font-weight: 600;
          color: #475569;
          margin-bottom: 8px;
        }

        .hour-condition {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          margin-bottom: 8px;
        }

        .condition-icon {
          width: 40px;
          height: 40px;
        }

        .condition-text {
          font-size: 0.75rem;
          color: #64748b;
          line-height: 1.2;
        }

        .hour-temp {
          margin-bottom: 8px;
        }

        .temp-main {
          display: block;
          font-size: 1.25rem;
          font-weight: 700;
          color: #1e293b;
        }

        .temp-feels {
          display: block;
          font-size: 0.75rem;
          color: #94a3b8;
        }

        .hour-details {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .detail-item {
          display: flex;
          justify-content: space-between;
          font-size: 0.75rem;
        }

        .detail-label {
          color: #94a3b8;
        }

        .detail-value {
          color: #475569;
          font-weight: 500;
        }

        @media (max-width: 640px) {
          .day-forecast {
            padding: 16px;
          }

          .day-header {
            flex-direction: column;
            align-items: flex-start;
          }

          .hour-card {
            min-width: 100px;
            padding: 10px;
          }

          .temp-main {
            font-size: 1.125rem;
          }
        }
      `}</style>
    </div>
  );
}

export default WeatherDayForecast;
