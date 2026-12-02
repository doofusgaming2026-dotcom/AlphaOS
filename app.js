const API_BASE = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';

const elements = {
  form: document.querySelector('#search-form'),
  input: document.querySelector('#city-input'),
  locationButton: document.querySelector('#location-button'),
  unitButton: document.querySelector('#unit-button'),
  status: document.querySelector('#status'),
  content: document.querySelector('#weather-content'),
  clock: document.querySelector('#clock'),
};

let useFahrenheit = false;
let latestWeather = null;

const weatherDescriptions = {
  0: ['Clear sky', '☀'],
  1: ['Mostly clear', '🌤'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁'],
  45: ['Foggy', '🌫'],
  48: ['Icy fog', '🌫'],
  51: ['Light drizzle', '🌦'],
  53: ['Drizzle', '🌦'],
  55: ['Heavy drizzle', '🌧'],
  56: ['Freezing drizzle', '🌧'],
  57: ['Heavy freezing drizzle', '🌧'],
  61: ['Light rain', '🌦'],
  63: ['Rain', '🌧'],
  65: ['Heavy rain', '🌧'],
  66: ['Freezing rain', '🌧'],
  67: ['Heavy freezing rain', '🌧'],
  71: ['Light snow', '🌨'],
  73: ['Snow', '❄'],
  75: ['Heavy snow', '❄'],
  77: ['Snow grains', '❄'],
  80: ['Rain showers', '🌦'],
  81: ['Heavy showers', '🌧'],
  82: ['Violent showers', '⛈'],
  85: ['Snow showers', '🌨'],
  86: ['Heavy snow showers', '❄'],
  izzle: ['Thunderstorm', '⛈'],
  96: ['Thunderstorm with hail', '⛈'],
  99: ['Heavy thunderstorm with hail', '⛈'],
};

function describeWeather(code) {
  if (code >= 95 && !weatherDescriptions[code]) return ['Thunderstorm', '⛈'];
  return weatherDescriptions[code] || ['Weather unavailable', '☁'];
}

function setStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
  elements.status.hidden = false;
}

function temperature(value) {
  const converted = useFahrenheit ? (value * 9) / 5 + 32 : value;
  return `${Math.round(converted)}°${useFahrenheit ? 'F' : 'C'}`;
}

function shortTemperature(value) {
  const converted = useFahrenheit ? (value * 9) / 5 + 32 : value;
  return `${Math.round(converted)}°`;
}

function formatDate(dateString, options) {
  return new Intl.DateTimeFormat(undefined, options).format(new Date(`${dateString}T12:00:00`));
}

function updateClock() {
  elements.clock.textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date());
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('The weather service could not be reached. Please try again.');
  return response.json();
}

async function findCity(name) {
  const params = new URLSearchParams({ name, count: '1', language: 'en', format: 'json' });
  const data = await getJson(`${GEOCODING_BASE}?${params}`);
  if (!data.results?.length) throw new Error(`Couldn't find “${name}”. Check the spelling and try again.`);
  return data.results[0];
}

async function getForecast(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    forecast_days: '5',
    timezone: 'auto',
  });
  return getJson(`${API_BASE}?${params}`);
}

function renderWeather(place, weather) {
  latestWeather = { place, weather };
  const current = weather.current;
  const currentDescription = describeWeather(current.weather_code);
  const today = weather.daily;

  document.querySelector('#location-name').textContent = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
  document.querySelector('#current-date').textContent = new Intl.DateTimeFormat(undefined, {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(new Date());
  document.querySelector('#condition').textContent = currentDescription[0];
  document.querySelector('#weather-icon').textContent = currentDescription[1];
  document.querySelector('#temperature').textContent = Math.round(current.temperature_2m);
  document.querySelector('.degree').textContent = `°${useFahrenheit ? 'F' : 'C'}`;
  document.querySelector('#feels-like').textContent = temperature(current.apparent_temperature);
  document.querySelector('#humidity').textContent = `${current.relative_humidity_2m}%`;
  document.querySelector('#wind').textContent = `${Math.round(current.wind_speed_10m)} ${weather.current_units.wind_speed_10m}`;
  document.querySelector('#high-low').textContent = `${shortTemperature(today.temperature_2m_max[0])} / ${shortTemperature(today.temperature_2m_min[0])}`;

  const hourlyNow = weather.hourly.time.findIndex((time) => time >= current.time);
  const start = hourlyNow < 0 ? 0 : hourlyNow;
  document.querySelector('#hourly-list').replaceChildren(...weather.hourly.time.slice(start, start + 8).map((time, index) => {
    const itemIndex = start + index;
    const [description, icon] = describeWeather(weather.hourly.weather_code[itemIndex]);
    const card = document.createElement('article');
    card.className = 'hour-card';
    const label = document.createElement('span');
    label.className = 'hour-label';
    label.textContent = itemIndex === start ? 'Now' : new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(new Date(time));
    const symbol = document.createElement('span');
    symbol.className = 'forecast-icon';
    symbol.textContent = icon;
    symbol.setAttribute('aria-label', description);
    const value = document.createElement('strong');
    value.textContent = shortTemperature(weather.hourly.temperature_2m[itemIndex]);
    card.append(label, symbol, value);
    return card;
  }));

  document.querySelector('#daily-list').replaceChildren(...today.time.map((date, index) => {
    const [description, icon] = describeWeather(today.weather_code[index]);
    const row = document.createElement('div');
    row.className = 'daily-row';
    const day = document.createElement('strong');
    day.textContent = index === 0 ? 'Today' : formatDate(date, { weekday: 'short' });
    const symbol = document.createElement('span');
    symbol.className = 'daily-condition';
    symbol.textContent = `${icon} ${description}`;
    const range = document.createElement('span');
    range.className = 'daily-range';
    range.textContent = `${shortTemperature(today.temperature_2m_max[index])} / ${shortTemperature(today.temperature_2m_min[index])}`;
    row.append(day, symbol, range);
    return row;
  }));

  elements.content.hidden = false;
  elements.status.hidden = true;
}

async function loadForPlace(place) {
  setStatus('Fetching the latest forecast…');
  elements.content.hidden = true;
  try {
    const weather = await getForecast(place.latitude, place.longitude);
    renderWeather(place, weather);
  } catch (error) {
    setStatus(error.message || 'Something went wrong while loading weather.', true);
  }
}

 elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const city = elements.input.value.trim();
  if (!city) return;
  setStatus('Looking up that city…');
  elements.content.hidden = true;
  try {
    await loadForPlace(await findCity(city));
  } catch (error) {
    setStatus(error.message || 'Could not find that city.', true);
  }
});

elements.locationButton.addEventListener('click', () => {
  if (!navigator.geolocation) {
    setStatus('Location is not supported by this browser. Search for a city instead.', true);
    return;
  }
  setStatus('Waiting for your location…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    try {
      const params = new URLSearchParams({ latitude: String(coords.latitude), longitude: String(coords.longitude), language: 'en', format: 'json' });
      const data = await getJson(`${GEOCODING_BASE}?${params}`);
      const result = data.results?.[0] || { name: 'Your location', latitude: coords.latitude, longitude: coords.longitude };
      await loadForPlace(result);
    } catch (error) {
      setStatus(error.message || 'Could not load weather for your location.', true);
    }
  }, () => setStatus('Could not access your location. Check browser permission or search for a city.', true));
});

elements.unitButton.addEventListener('click', () => {
  useFahrenheit = !useFahrenheit;
  elements.unitButton.textContent = useFahrenheit ? '°F' : '°C';
  if (latestWeather) renderWeather(latestWeather.place, latestWeather.weather);
});

updateClock();
setInterval(updateClock, 30_000);
findCity('London').then(loadForPlace).catch((error) => setStatus(error.message || 'Could not load the starter city.', true));
