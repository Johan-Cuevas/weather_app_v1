import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import WeatherSearchPage from '../pages/weather-search/index';
import * as api from '@/lib/api';


// Mock the API module
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  fetchWeather: jest.fn(),
  fetchForecast: jest.fn(),
}));

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('WeatherSearchPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('renders the search page with input and button', () => {
    render(<WeatherSearchPage />);
    
    expect(screen.getByText('Weather Search')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/enter city name/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /search/i })).toBeInTheDocument();
  });

  it('shows validation error for empty input submission', async () => {
    render(<WeatherSearchPage />);
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText('Please enter a city name')).toBeInTheDocument();
    });
    
    // Verify no API call was made
    expect(api.fetchWeather).not.toHaveBeenCalled();
  });

  it('displays weather result on successful search', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'London',
        temperature: 15.5,
        temperatureUnit: 'C',
        conditionText: 'Partly cloudy',
        conditionIcon: 'https://example.com/icon.png',
        country: 'United Kingdom',
        region: 'City of London',
        retrievedAt: '2025-11-25T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'London', region: 'City of London', country: 'United Kingdom', tzId: 'Europe/London', localtime: '2025-11-25 15:04' },
        days: [{ date: '2025-11-25', sunrise: '07:30 AM', sunset: '04:00 PM', isPartial: false, hours: [] }],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText(/London, City of London, United Kingdom/)).toBeInTheDocument();
      expect(screen.getByText('Partly cloudy')).toBeInTheDocument();
    });
  });

  it('shows loading indicator while fetching', async () => {
    // Make fetch take some time
    (api.fetchWeather as jest.Mock).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ success: true, data: {} }), 100))
    );
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('displays error message for city not found', async () => {
    const mockErrorResult = {
      success: false,
      error: {
        type: 'city_not_found',
        message: "City 'asdfghj' not found. Please check the spelling and try again.",
        code: 404,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockErrorResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'asdfghj' } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText('City Not Found')).toBeInTheDocument();
    });
  });

  it('displays network error with retry button', async () => {
    const mockErrorResult = {
      success: false,
      error: {
        type: 'network_error',
        message: 'Network error — please try again.',
        code: null,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockErrorResult);
    // No need to mock fetchForecast as it won't be called on weather error
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText('Network Error')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });
  });

  it('shows unit toggle with C and F options', () => {
    render(<WeatherSearchPage />);
    
    expect(screen.getByRole('button', { name: /celsius/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /fahrenheit/i })).toBeInTheDocument();
  });

  it('toggles temperature unit when clicking unit buttons', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'London',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'UK',
        region: null,
        retrievedAt: '2025-11-25T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'London', region: '', country: 'UK', tzId: 'Europe/London', localtime: '2025-11-25 15:04' },
        days: [{ date: '2025-11-25', sunrise: '07:30 AM', sunset: '04:00 PM', isPartial: false, hours: [] }],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    // Submit search
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByText('20°C')).toBeInTheDocument();
    });
    
    // Switch to Fahrenheit
    const fahrenheitButton = screen.getByRole('button', { name: /fahrenheit/i });
    fireEvent.click(fahrenheitButton);
    
    // Temperature should be converted (20°C = 68°F)
    await waitFor(() => {
      expect(screen.getByText('68°F')).toBeInTheDocument();
    });
  });
});

describe('Input Validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('shows validation error for input exceeding 200 characters', async () => {
    render(<WeatherSearchPage />);
    
    const longInput = 'a'.repeat(201);
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: longInput } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText(/200 characters/i)).toBeInTheDocument();
    });
    
    expect(api.fetchWeather).not.toHaveBeenCalled();
  });

  it('clears validation error when user types valid input', async () => {
    render(<WeatherSearchPage />);
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText('Please enter a city name')).toBeInTheDocument();
    });
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    
    await waitFor(() => {
      expect(screen.queryByText('Please enter a city name')).not.toBeInTheDocument();
    });
  });
});

describe('Forecast Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('shows day selector buttons after successful weather search', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'Dallas', region: 'Texas', country: 'USA', tzId: 'America/Chicago', localtime: '2025-11-28 15:04' },
        days: [{ date: '2025-11-28', sunrise: '07:08 AM', sunset: '05:21 PM', isPartial: false, hours: [] }],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByText('View Hourly Forecast')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /3 days/i })).toBeInTheDocument();
    });
  });

  it('fetches and displays 1-day forecast when clicking Today button', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: {
          name: 'Dallas',
          region: 'Texas',
          country: 'USA',
          tzId: 'America/Chicago',
        },
        days: [
          {
            date: '2025-11-28',
            sunrise: '07:08 AM',
            sunset: '05:21 PM',
            isPartial: false,
            hours: [
              {
                time: '2025-11-28 12:00',
                condition: 'Sunny',
                iconUrl: 'https://example.com/sunny.png',
                temperature: 22,
                feelsLike: 21,
                uvIndex: 5,
                windMph: 10,
                chanceOfRain: 0,
              },
            ],
          },
        ],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    // First, search for a city
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/Dallas, Texas, USA/)).toBeInTheDocument();
    });

    // Click on Today button
    fireEvent.click(screen.getByRole('button', { name: /today/i }));

    await waitFor(() => {
      // Should show sunrise/sunset
      expect(screen.getByText(/07:08 AM/)).toBeInTheDocument();
      expect(screen.getByText(/05:21 PM/)).toBeInTheDocument();
      // Should show timezone label
      expect(screen.getByText(/Times shown in local time for Dallas/i)).toBeInTheDocument();
    });

    expect(api.fetchForecast).toHaveBeenCalledWith('Dallas', 1);
  });

  it('displays chance of rain correctly including 0% and 100%', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'Dallas', region: 'Texas', country: 'USA', tzId: 'America/Chicago' },
        days: [
          {
            date: '2025-11-28',
            sunrise: '07:08 AM',
            sunset: '05:21 PM',
            isPartial: false,
            hours: [
              { time: '2025-11-28 00:00', condition: 'Clear', iconUrl: null, temperature: 15, feelsLike: 14, uvIndex: 0, windMph: 5, chanceOfRain: 0 },
              { time: '2025-11-28 12:00', condition: 'Rain', iconUrl: null, temperature: 18, feelsLike: 17, uvIndex: 2, windMph: 15, chanceOfRain: 100 },
            ],
          },
        ],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /today/i }));

    await waitFor(() => {
      // Should show both 0% and 100% chance of rain
      expect(screen.getByText('0%')).toBeInTheDocument();
      expect(screen.getByText('100%')).toBeInTheDocument();
    });
  });

  it('displays forecast for multiple days when selecting 2 or 3 days', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'Dallas', region: 'Texas', country: 'USA', tzId: 'America/Chicago' },
        days: [
          { date: '2025-11-28', sunrise: '07:08 AM', sunset: '05:21 PM', isPartial: false, hours: [] },
          { date: '2025-11-29', sunrise: '07:09 AM', sunset: '05:20 PM', isPartial: false, hours: [] },
        ],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

    await waitFor(() => {
      // Should show both days with separate sunrise/sunset
      expect(screen.getByText(/07:08 AM/)).toBeInTheDocument();
      expect(screen.getByText(/07:09 AM/)).toBeInTheDocument();
    });

    expect(api.fetchForecast).toHaveBeenCalledWith('Dallas', 2);
  });

  it('shows clamping message when days are clamped to 3', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'Dallas', region: 'Texas', country: 'USA', tzId: 'America/Chicago' },
        days: [
          { date: '2025-11-28', sunrise: '07:08 AM', sunset: '05:21 PM', isPartial: false, hours: [] },
          { date: '2025-11-29', sunrise: '07:09 AM', sunset: '05:20 PM', isPartial: false, hours: [] },
          { date: '2025-11-30', sunrise: '07:10 AM', sunset: '05:19 PM', isPartial: false, hours: [] },
        ],
        maxDays: 3,
        message: 'Requested 5 days, but maximum is 3 days. Showing 3 days.',
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /3 days/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /3 days/i }));

    await waitFor(() => {
      expect(screen.getByText(/maximum is 3 days/i)).toBeInTheDocument();
    });
  });

  it('shows partial day warning when isPartial is true', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastResult = {
      success: true,
      data: {
        location: { name: 'Dallas', region: 'Texas', country: 'USA', tzId: 'America/Chicago' },
        days: [
          { date: '2025-11-28', sunrise: '07:08 AM', sunset: '05:21 PM', isPartial: true, hours: [] },
        ],
        maxDays: 3,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /today/i }));

    await waitFor(() => {
      expect(screen.getByText(/some hours unavailable/i)).toBeInTheDocument();
    });
  });

  it('shows forecast error for invalid city', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastError = {
      success: false,
      error: {
        type: 'location_not_found',
        message: "We couldn't find that location. Please check the spelling and try again.",
        code: 404,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastError);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /today/i }));

    await waitFor(() => {
      expect(screen.getByText('Location Not Found')).toBeInTheDocument();
    });
  });

  it('shows rate limit error with retry option', async () => {
    const mockWeatherResult = {
      success: true,
      data: {
        locationName: 'Dallas',
        temperature: 20,
        temperatureUnit: 'C',
        conditionText: 'Clear',
        conditionIcon: null,
        country: 'USA',
        region: 'Texas',
        retrievedAt: '2025-11-28T15:04:05Z',
      },
    };

    const mockForecastError = {
      success: false,
      error: {
        type: 'rate_limited',
        message: "We're getting a lot of requests right now. Please try again in a moment.",
        code: 429,
      },
    };
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecastError);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'Dallas' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /today/i }));

    await waitFor(() => {
      expect(screen.getByText('Too Many Requests')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });
  });
});

describe('Auto-select Current Day Feature', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  const mockWeatherResult = {
    success: true,
    data: {
      locationName: 'London',
      temperature: 15,
      temperatureUnit: 'C',
      conditionText: 'Cloudy',
      conditionIcon: null,
      country: 'UK',
      region: 'England',
      retrievedAt: '2025-11-29T14:00:00Z',
    },
  };

  const createMockForecastResult = (days: { date: string; isPartial?: boolean }[], localtime?: string) => ({
    success: true,
    data: {
      location: {
        name: 'London',
        region: 'England',
        country: 'UK',
        tzId: 'Europe/London',
        localtime: localtime || '2025-11-29 14:30',
      },
      days: days.map(d => ({
        date: d.date,
        sunrise: '07:30 AM',
        sunset: '04:00 PM',
        isPartial: d.isPartial || false,
        hours: [],
      })),
      maxDays: 3,
    },
  });

  describe('User Story 1: Auto-select current day forecast (T012)', () => {
    it('auto-selects the current day forecast after search', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
        { date: '2025-12-01' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      // Search for a city
      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
      });

      // Click Today to load forecast
      fireEvent.click(screen.getByRole('button', { name: /today/i }));

      await waitFor(() => {
        // The current day (2025-11-29) should be auto-selected and have visual indication
        const selectedDay = screen.getByRole('button', { name: /November 29, 2025.*selected/i });
        expect(selectedDay).toBeInTheDocument();
        expect(selectedDay).toHaveAttribute('aria-selected', 'true');
      });
    });

    it('shows selected indicator on the auto-selected day', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      await waitFor(() => {
        // Check that the checkmark indicator is shown
        expect(screen.getByText('✓')).toBeInTheDocument();
      });
    });
  });

  describe('User Story 2: Preserve manual selection (T016)', () => {
    it('allows manual selection of a different day after auto-select', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      await waitFor(() => {
        // First day should be auto-selected
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
      });

      // Click on the second day to manually select it
      const secondDay = screen.getByRole('button', { name: /November 30, 2025/i });
      fireEvent.click(secondDay);

      await waitFor(() => {
        // Second day should now be selected
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
        // First day should no longer be selected
        expect(screen.queryByRole('button', { name: /November 29, 2025.*selected/i })).not.toBeInTheDocument();
      });
    });

    it('preserves manual selection after unit toggle change', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
      });

      // Manually select second day
      const secondDay = screen.getByRole('button', { name: /November 30, 2025/i });
      fireEvent.click(secondDay);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
      });

      // Toggle temperature unit
      const fahrenheitButton = screen.getByRole('button', { name: /fahrenheit/i });
      fireEvent.click(fahrenheitButton);

      // Manual selection should be preserved
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
      });
    });

    it('resets selection when a new search is performed', async () => {
      const mockForecast1 = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
      ]);

      const mockForecast2 = createMockForecastResult([
        { date: '2025-11-29' },
        { date: '2025-11-30' },
      ], '2025-11-29 10:00');

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock)
        .mockResolvedValueOnce(mockForecast1)
        .mockResolvedValueOnce(mockForecast2);

      render(<WeatherSearchPage />);

      // First search
      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
      });

      // Manually select second day
      const secondDay = screen.getByRole('button', { name: /November 30, 2025/i });
      fireEvent.click(secondDay);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
      });

      // Perform a new search
      fireEvent.change(input, { target: { value: 'Paris' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      // After new search, auto-selection should apply again (first/current day)
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
      });
    });
  });

  describe('User Story 3: Handle missing or partial forecast data (T019)', () => {
    it('selects first available day when current day is not in forecast', async () => {
      // Forecast starts from tomorrow (no current day)
      const mockForecast = createMockForecastResult([
        { date: '2025-11-30' },
        { date: '2025-12-01' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /2 days/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /2 days/i }));

      await waitFor(() => {
        // First available day (Nov 30) should be selected as fallback
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
      });
    });

    it('selects single day when only one forecast day is available', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29' },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /today/i }));

      await waitFor(() => {
        // Single day should be auto-selected
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
      });
    });

    it('handles partial day data and still selects appropriately', async () => {
      const mockForecast = createMockForecastResult([
        { date: '2025-11-29', isPartial: true },
      ]);

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock).mockResolvedValue(mockForecast);

      render(<WeatherSearchPage />);

      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /today/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /today/i }));

      await waitFor(() => {
        // Partial day should still be auto-selected
        expect(screen.getByRole('button', { name: /November 29, 2025.*selected/i })).toBeInTheDocument();
        // And show the partial warning
        expect(screen.getByText(/some hours unavailable/i)).toBeInTheDocument();
      });
    });
  });

  describe('Race condition handling (T022)', () => {
    it('ignores stale forecast responses from previous searches', async () => {
      let resolveFirst: (value: any) => void;
      let resolveSecond: (value: any) => void;
      const firstForecastPromise = new Promise((resolve) => {
        resolveFirst = resolve;
      });
      const secondForecastPromise = new Promise((resolve) => {
        resolveSecond = resolve;
      });

      const mockForecast1 = createMockForecastResult([
        { date: '2025-11-29' },
      ]);
      const mockForecast2 = createMockForecastResult([
        { date: '2025-11-30' },
        { date: '2025-12-01' },
      ], '2025-11-30 12:00');

      (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
      (api.fetchForecast as jest.Mock)
        .mockImplementationOnce(() => firstForecastPromise)
        .mockImplementationOnce(() => secondForecastPromise);

      render(<WeatherSearchPage />);

      // First search - this triggers auto-fetch of forecast
      const input = screen.getByPlaceholderText(/enter city name/i);
      fireEvent.change(input, { target: { value: 'London' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      // Wait for weather to load and auto-fetch to start
      await waitFor(() => {
        expect(screen.getByText(/London/)).toBeInTheDocument();
      });

      // Immediately start a new search before first forecast completes
      fireEvent.change(input, { target: { value: 'Paris' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));

      // Wait for second weather search to complete (triggers second auto-fetch)
      await waitFor(() => {
        // fetchForecast should have been called twice (once per search)
        expect(api.fetchForecast).toHaveBeenCalledTimes(2);
      });

      // Second response arrives first
      resolveSecond!(mockForecast2);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
      });

      // Now resolve the first (stale) request
      resolveFirst!(mockForecast1);

      // Wait a bit to ensure any potential updates would happen
      await new Promise(resolve => setTimeout(resolve, 100));

      // Selection should still be from the second (latest) request
      expect(screen.getByRole('button', { name: /November 30, 2025.*selected/i })).toBeInTheDocument();
    });
  });
});
