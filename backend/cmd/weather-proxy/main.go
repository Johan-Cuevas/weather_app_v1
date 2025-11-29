package main

import (
	"log"
	"net/http"
	"os"

	"github.com/joho/godotenv"

	"weather-proxy/internal/cache"
	"weather-proxy/internal/handler"
	"weather-proxy/internal/middleware"
	"weather-proxy/internal/provider"
	"weather-proxy/internal/server"
)

func main() {
	// Load environment variables from a .env file if present (development convenience).
	// This is non-fatal: if the file is absent, we continue using the environment.
	if err := godotenv.Load(); err == nil {
		log.Println("Loaded .env file")
	}

	// Get port from environment or default to 8080
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	// Get WeatherAPI key from environment
	apiKey := os.Getenv("WEATHERAPI_KEY")
	if apiKey == "" {
		log.Println("WARNING: WEATHERAPI_KEY environment variable not set")
	}

	// Initialize cache with 60s TTL
	weatherCache := cache.New(60)

	// Initialize weather provider client
	weatherProvider := provider.NewWeatherAPIClient(apiKey)

	// Initialize weather handler
	weatherHandler := handler.NewWeatherHandler(weatherProvider, weatherCache)

	// Create router
	mux := http.NewServeMux()

	// Register observability endpoints
	server.RegisterObservability(mux)

	// Register weather API endpoints
	mux.HandleFunc("/api/weather", weatherHandler.GetWeather)
	mux.HandleFunc("/api/weather/forecast", weatherHandler.GetForecast)

	// Apply rate limiting middleware
	rateLimiter := middleware.NewRateLimiter(60) // 60 requests per minute per IP
	handlerWithMiddleware := rateLimiter.Middleware(mux)

	// Apply CORS middleware (allow frontend to call backend). Set FRONTEND_ORIGIN env to restrict.
	frontendOrigin := os.Getenv("FRONTEND_ORIGIN") // e.g. http://localhost:3000
	cors := middleware.NewCORS(frontendOrigin)
	handlerWithMiddleware = cors.Middleware(handlerWithMiddleware)

	// Start server
	addr := ":" + port
	log.Printf("Starting weather-proxy server on %s", addr)
	if err := http.ListenAndServe(addr, handlerWithMiddleware); err != nil {
		log.Fatalf("Server failed to start: %v", err)
	}
}
