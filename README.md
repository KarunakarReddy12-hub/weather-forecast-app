# Weather Forecast App

A responsive weather app built with HTML, CSS and vanilla JavaScript. It shows live weather for the user's location or any searched city.

## Features
- Weather for your current location (Geolocation API) or any city (search with suggestions)
- Current temperature, conditions, feels-like, humidity, wind, sunrise and sunset
- 24-hour forecast, hourly chance-of-rain chart and 7-day forecast
- Air quality index (US AQI, PM2.5, PM10)
- Save favorite cities, switch between °C and °F (stored in localStorage)
- Background theme changes with the weather and time of day
- Mobile-friendly layout, keyboard focus styles, loading and error states

## APIs (no API key required)
- [Open-Meteo Forecast](https://open-meteo.com/en/docs) and [Geocoding](https://open-meteo.com/en/docs/geocoding-api)
- [Open-Meteo Air Quality](https://open-meteo.com/en/docs/air-quality-api)
- [BigDataCloud reverse geocoding](https://www.bigdatacloud.com/free-api/free-reverse-geocode-to-city-api) for turning GPS coordinates into a city name

## Run locally
```bash
python -m http.server 8000
# open http://localhost:8000
```

## Project structure
```
index.html   page structure
style.css    responsive layout and weather themes
script.js    API calls, rendering, search, favorites
```

## What I learned
- Fetching and combining data from several REST APIs with `async/await` and `Promise.all`
- Debouncing user input, handling errors and empty states
- Responsive layout with CSS Grid, Flexbox and media queries
