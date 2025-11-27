import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import WeatherSearchPage from '../pages/weather-search/index';
import * as api from '@/lib/api';


// Mock the API module
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  fetchWeather: jest.fn(),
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
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    
    render(<WeatherSearchPage />);
    
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    
    const searchButton = screen.getByRole('button', { name: /search/i });
    fireEvent.click(searchButton);
    
    await waitFor(() => {
      expect(screen.getByText(/London/)).toBeInTheDocument();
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
    
    (api.fetchWeather as jest.Mock).mockResolvedValue(mockWeatherResult);
    
    render(<WeatherSearchPage />);
    
    // Submit search
    const input = screen.getByPlaceholderText(/enter city name/i);
    fireEvent.change(input, { target: { value: 'London' } });
    fireEvent.click(screen.getByRole('button', { name: /search/i }));
    
    await waitFor(() => {
      expect(screen.getByText(/20/)).toBeInTheDocument();
    });
    
    // Switch to Fahrenheit
    const fahrenheitButton = screen.getByRole('button', { name: /fahrenheit/i });
    fireEvent.click(fahrenheitButton);
    
    // Temperature should be converted (20°C = 68°F)
    await waitFor(() => {
      expect(screen.getByText(/68/)).toBeInTheDocument();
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
