import React from 'react';
import { TemperatureUnit } from '@/lib/userPreferences';

interface UnitToggleProps {
  unit: TemperatureUnit;
  onChange: (unit: TemperatureUnit) => void;
}

/**
 * UnitToggle component for switching between Celsius and Fahrenheit.
 */
export function UnitToggle({ unit, onChange }: UnitToggleProps) {
  return (
    <div className="unit-toggle" role="group" aria-label="Temperature unit">
      <button
        type="button"
        className={`unit-toggle-btn ${unit === 'C' ? 'active' : ''}`}
        onClick={() => onChange('C')}
        aria-pressed={unit === 'C'}
        aria-label="Celsius"
      >
        °C
      </button>
      <button
        type="button"
        className={`unit-toggle-btn ${unit === 'F' ? 'active' : ''}`}
        onClick={() => onChange('F')}
        aria-pressed={unit === 'F'}
        aria-label="Fahrenheit"
      >
        °F
      </button>
      <style jsx>{`
        .unit-toggle {
          display: inline-flex;
          border: 1px solid #ddd;
          border-radius: 6px;
          overflow: hidden;
        }
        
        .unit-toggle-btn {
          padding: 8px 16px;
          border: none;
          background: #fff;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: #666;
          transition: all 0.2s ease;
        }
        
        .unit-toggle-btn:hover {
          background: #f5f5f5;
        }
        
        .unit-toggle-btn.active {
          background: #0070f3;
          color: #fff;
        }
        
        .unit-toggle-btn:first-child {
          border-right: 1px solid #ddd;
        }
        
        .unit-toggle-btn.active:first-child {
          border-right-color: #0070f3;
        }
      `}</style>
    </div>
  );
}

export default UnitToggle;
