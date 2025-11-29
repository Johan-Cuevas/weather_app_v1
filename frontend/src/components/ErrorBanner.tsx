import React from 'react';
import { ApiError } from '@/lib/api';

interface ErrorBannerProps {
  error: ApiError;
  onRetry?: () => void;
}

/**
 * ErrorBanner component displays error messages to the user.
 */
export function ErrorBanner({ error, onRetry }: ErrorBannerProps) {
  // Get user-friendly error message and icon based on error type
  const getErrorDetails = () => {
    switch (error.type) {
      case 'city_not_found':
        return {
          icon: '🔍',
          title: 'City Not Found',
          message: error.message,
          showRetry: false,
        };
      case 'location_not_found':
        return {
          icon: '🔍',
          title: 'Location Not Found',
          message: error.message || "We couldn't find that location. Please check the spelling and try again.",
          showRetry: false,
        };
      case 'validation_error':
        return {
          icon: '⚠️',
          title: 'Invalid Input',
          message: error.message,
          showRetry: false,
        };
      case 'api_key_invalid':
        return {
          icon: '🔑',
          title: 'Service Error',
          message: 'Service temporarily unavailable. Please try again later.',
          showRetry: true,
        };
      case 'rate_limited':
        return {
          icon: '⏱️',
          title: 'Too Many Requests',
          message: error.message || "We're getting a lot of requests right now. Please try again in a moment.",
          showRetry: true,
        };
      case 'network_error':
        return {
          icon: '🌐',
          title: 'Network Error',
          message: error.message,
          showRetry: true,
        };
      default:
        return {
          icon: '❌',
          title: 'Error',
          message: error.message || 'An unexpected error occurred. Please try again.',
          showRetry: true,
        };
    }
  };

  const details = getErrorDetails();

  return (
    <div className="error-banner" role="alert" aria-live="polite">
      <div className="error-icon">{details.icon}</div>
      <div className="error-content">
        <h3 className="error-title">{details.title}</h3>
        <p className="error-message">{details.message}</p>
        {details.showRetry && onRetry && (
          <button
            type="button"
            className="retry-button"
            onClick={onRetry}
          >
            Try Again
          </button>
        )}
      </div>
      
      <style jsx>{`
        .error-banner {
          display: flex;
          align-items: flex-start;
          gap: 16px;
          background: #fef2f2;
          border: 1px solid #fecaca;
          border-radius: 12px;
          padding: 16px 20px;
          max-width: 400px;
          margin: 0 auto;
        }
        
        .error-icon {
          font-size: 1.5rem;
          flex-shrink: 0;
        }
        
        .error-content {
          flex: 1;
        }
        
        .error-title {
          margin: 0 0 4px 0;
          font-size: 1rem;
          font-weight: 600;
          color: #991b1b;
        }
        
        .error-message {
          margin: 0;
          font-size: 0.875rem;
          color: #b91c1c;
          line-height: 1.5;
        }
        
        .retry-button {
          margin-top: 12px;
          padding: 8px 16px;
          background: #dc2626;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.2s ease;
        }
        
        .retry-button:hover {
          background: #b91c1c;
        }
        
        .retry-button:focus {
          outline: 2px solid #dc2626;
          outline-offset: 2px;
        }
      `}</style>
    </div>
  );
}

export default ErrorBanner;
