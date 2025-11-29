// Package server provides server setup and observability endpoints.
package server

import (
	"encoding/json"
	"net/http"

	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
)

var (
	// httpRequestsTotal counts the total number of HTTP requests.
	httpRequestsTotal = prometheus.NewCounterVec(
		prometheus.CounterOpts{
			Name: "http_requests_total",
			Help: "Total number of HTTP requests",
		},
		[]string{"path", "method", "status"},
	)

	// httpRequestDuration tracks the duration of HTTP requests.
	httpRequestDuration = prometheus.NewHistogramVec(
		prometheus.HistogramOpts{
			Name:    "http_request_duration_seconds",
			Help:    "Duration of HTTP requests in seconds",
			Buckets: prometheus.DefBuckets,
		},
		[]string{"path", "method"},
	)

	// cacheHits tracks cache hit/miss counts.
	cacheHits = prometheus.NewCounterVec(
		prometheus.CounterOpts{
			Name: "cache_hits_total",
			Help: "Total number of cache hits and misses",
		},
		[]string{"result"},
	)

	// forecastRequests tracks forecast API requests.
	forecastRequests = prometheus.NewCounterVec(
		prometheus.CounterOpts{
			Name: "forecast_requests_total",
			Help: "Total number of forecast requests",
		},
		[]string{"city", "days", "status"},
	)

	// forecastLatency tracks forecast request latency.
	forecastLatency = prometheus.NewHistogramVec(
		prometheus.HistogramOpts{
			Name:    "forecast_request_duration_seconds",
			Help:    "Duration of forecast requests in seconds",
			Buckets: prometheus.DefBuckets,
		},
		[]string{"city", "days"},
	)
)

func init() {
	// Register metrics with Prometheus
	prometheus.MustRegister(httpRequestsTotal)
	prometheus.MustRegister(httpRequestDuration)
	prometheus.MustRegister(cacheHits)
	prometheus.MustRegister(forecastRequests)
	prometheus.MustRegister(forecastLatency)
}

// HealthResponse represents the health check response.
type HealthResponse struct {
	Status string `json:"status"`
}

// RegisterObservability registers health and metrics endpoints.
func RegisterObservability(mux *http.ServeMux) {
	// Health check endpoint
	mux.HandleFunc("/healthz", handleHealth)

	// Prometheus metrics endpoint
	mux.Handle("/metrics", promhttp.Handler())
}

// handleHealth handles the /healthz endpoint.
func handleHealth(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.WriteHeader(http.StatusMethodNotAllowed)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(HealthResponse{Status: "ok"})
}

// RecordCacheHit records a cache hit.
func RecordCacheHit() {
	cacheHits.WithLabelValues("hit").Inc()
}

// RecordCacheMiss records a cache miss.
func RecordCacheMiss() {
	cacheHits.WithLabelValues("miss").Inc()
}
