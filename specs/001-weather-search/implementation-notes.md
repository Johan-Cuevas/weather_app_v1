# Implementation Notes (non-normative)

These notes contain implementation details and example endpoints for developers. They are intentionally non-normative and should not be treated as part of the formal feature contract.

## Example provider

- Provider: WeatherAPI (example)
- Example endpoint (do not embed API keys in client code):

```
https://api.weatherapi.com/v1/forecast.json?key=<YOUR_API_KEY>&q=London&days=1
```

- Example usage notes:
  - Use a server-side proxy or backend to store and use the API key; never expose keys in client-side code.
  - Request parameters: `q` for location query, optional `days` to control forecast range; for current conditions `days=1` is sufficient.
  - Handle API error responses for "city not found", rate limiting, and invalid API key as described in the feature acceptance criteria.

## Alternatives

- Any third-party weather API that returns current conditions and a short condition text is acceptable. Implementers may choose a different provider; update these notes when a change is made.
