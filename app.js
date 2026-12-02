const API_BASE = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const $ = (selector) => document.querySelector(selector);
const ui = { form: $('#search-form'), input: $('#city-input'), location: $('#location-button'), unit: $('#unit-button'), status: $('#status'), content: $('#weather-content') };
let fahrenheit = false;
let lastWeather;

const conditions = {
  0: ['Clear sky', '☀'], 1: ['Mostly clear', '🌤'], 2: ['Partly cloudy', '⛅'], 3: ['Overcast', '☁'],
  45: ['Foggy', '🌫'], 48: ['Icy fog', '🌫'], 51: ['Light drizzle', '🌦'], 53: ['Drizzle', '🌦'], 55: ['Heavy drizzle', '🌧'],
  56: ['Freezing drizzle', '🌧'], 57: ['Heavy freezing drizzle', '🌧'], 61: ['Light rain', '🌦'], 63: ['Rain', '🌧'], 65: ['Heavy rain', '🌧'],
  66: ['Freezing rain', '🌧'], 67: ['Heavy freezing rain', '🌧'], 71: ['Light snow', '🌨'], 73: ['Snow', '❄'], 75: ['Heavy snow', '❄'],
  77: ['Snow grains', '❄'], 80: ['Rain showers', '🌦'], 81: ['Heavy showers', '🌧'], 82: ['Violent showers', '⛈'],
  85: ['Snow showers', '🌨'], 86: ['Heavy snow showers', '❄'], 95: ['Thunderstorm', '⛈'], 96: ['Thunderstorm with hail', '⛈'], 99: ['Heavy thunderstorm with hail', '⛈'],
};
const describe = (code) => conditions[code] || (code >= 95 ? conditions[95] : ['Weather unavailable', '☁']);
const toTemp = (value) => `${Math.round(fahrenheit ? value * 9 / 5 + 32 : value)}°${fahrenheit ? 'F' : 'C'}`;
const toShortTemp = (value) => `${Math.round(fahrenheit ? value * 9 / 5 + 32 : value)}°`;

function setStatus(text, error = false) {
  ui.status.textContent = text;
  ui.status.classList.toggle('error', error);
  ui.status.hidden = false;
}
async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Weather service unavailable. Please try again.');
  return response.json();
}
async function lookupCity(name) {
  const query = new URLSearchParams({ name, count: '1', language: 'en', format: 'json' });
  const data = await getJson(`${GEOCODING_BASE}?${query}`);
  if (!data.results?.length) throw new Error(`Could not find “${name}”. Check the spelling and try again.`);
  return data.results[0];
}
async function forecast(place) {
  const query = new URLSearchParams({
    latitude: String(place.latitude), longitude: String(place.longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly: 'temperature_2m,weather_code', daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    forecast_days: '5', timezone: 'auto',
  });
  return getJson(`${API_BASE}?${query}`);
}
function render(place, data) {
  lastWeather = { place, data };
  const current = data.current;
  const [label, icon] = describe(current.weather_code);
  $('#location-name').textContent = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
  $('#current-date').textContent = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  $('#condition').textContent = label;
  $('#weather-icon').textContent = icon;
  $('#temperature').textContent = Math.round(current.temperature_2m);
  $('#degree').textContent = `°${fahrenheit ? 'F' : 'C'}`;
  $('#feels-like').textContent = toTemp(current.apparent_temperature);
  $('#humidity').textContent = `${current.relative_humidity_2m}%`;
  $('#wind').textContent = `${Math.round(current.wind_speed_10m)} ${data.current_units.wind_speed_10m}`;
  $('#high-low').textContent = `${toShortTemp(data.daily.temperature_2m_max[0])} / ${toShortTemp(data.daily.temperature_2m_min[0])}`;

  const firstHour = Math.max(0, data.hourly.time.findIndex((time) => time >= current.time));
  $('#hourly-list').replaceChildren(...data.hourly.time.slice(firstHour, firstHour + 8).map((time, offset) => {
    const index = firstHour + offset;
    const card = document.createElement('article');
    card.className = 'hour-card';
    const timeLabel = document.createElement('span');
    timeLabel.className = 'hour-label';
    timeLabel.textContent = offset === 0 ? 'Now' : new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(new Date(time));
    const symbol = document.createElement('span');
    symbol.className = 'forecast-icon';
    symbol.textContent = describe(data.hourly.weather_code[index])[1];
    const temp = document.createElement('strong');
    temp.textContent = toShortTemp(data.hourly.temperature_2m[index]);
    card.append(timeLabel, symbol, temp);
    return card;
  }));
  $('#daily-list').replaceChildren(...data.daily.time.map((day, index) => {
    const row = document.createElement('div');
    row.className = 'daily-row';
    const name = document.createElement('strong');
    name.textContent = index === 0 ? 'Today' : new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(new Date(`${day}T12:00:00`));
    const condition = document.createElement('span');
    condition.className = 'daily-condition';
    condition.textContent = `${describe(data.daily.weather_code[index])[1]} ${describe(data.daily.weather_code[index])[0]}`;
    const range = document.createElement('span');
    range.className = 'daily-range';
    range.textContent = `${toShortTemp(data.daily.temperature_2m_max[index])} / ${toShortTemp(data.daily.temperature_2m_min[index])}`;
    row.append(name, condition, range);
    return row;
  }));
  ui.content.hidden = false;
  ui.status.hidden = true;
}
async function load(place) {
  setStatus('Fetching the latest forecast…');
  ui.content.hidden = true;
  try { render(place, await forecast(place)); }
  catch (error) { setStatus(error.message || 'Could not load weather.', true); }
}
ui.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const name = ui.input.value.trim();
  if (!name) return;
  setStatus('Looking up that city…');
  ui.content.hidden = true;
  try { await load(await lookupCity(name)); }
  catch (error) { setStatus(error.message || 'Could not find that city.', true); }
});
ui.location.addEventListener('click', () => {
  if (!navigator.geolocation) { setStatus('Location is not supported. Search for a city instead.', true); return; }
  setStatus('Waiting for your location…');
  navigator.geolocation.getCurrentPosition(async ({ coords }) => {
    const place = { name: 'Your location', latitude: coords.latitude, longitude: coords.longitude };
    await load(place);
  }, () => setStatus('Could not access your location. Check browser permission or search for a city.', true));
});
ui.unit.addEventListener('click', () => {
  fahrenheit = !fahrenheit;
  ui.unit.textContent = `°${fahrenheit ? 'F' : 'C'}`;
  if (lastWeather) render(lastWeather.place, lastWeather.data);
});
function updateClock() {
  const time = new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date());
  $('#clock').textContent = time;
  $('#taskbar-clock').textContent = time;
}
updateClock();
setInterval(updateClock, 30_000);
lookupCity('London').then(load).catch((error) => setStatus(error.message || 'Could not load starter city.', true));
