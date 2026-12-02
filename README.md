# AlphaOS Weather Desk

A beginner-friendly weather dashboard with a retro desktop-inspired interface. It runs as a static website—no build tools, server, or API key required.

## Try it

1. Open `index.html` in a browser, or publish the repository with GitHub Pages.
2. The dashboard starts with London. Search for another city, use **My location**, or switch between Celsius and Fahrenheit.
3. Location access requires browser permission and usually a secure context (HTTPS or localhost).

## How it works

- City names are looked up with the free [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api).
- Current conditions and forecasts come from the [Open-Meteo Forecast API](https://open-meteo.com/en/docs).
- No API key or third-party JavaScript packages are used.

The weather service can be unavailable occasionally; if so, try again later. This is a front-end dashboard prototype, not yet a bootable operating system.
