// Weather Forecast App — uses the free Open-Meteo REST APIs (no API key needed)
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const REVERSE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";
const DEFAULT_PLACE = { name: "Hyderabad", admin1: "Telangana", country: "India", latitude: 17.385, longitude: 78.4867 };

// WMO weather code -> [description, icon, theme]
const CODES = {
  0: ["Clear sky", "☀️", "clear"], 1: ["Mainly clear", "🌤️", "clear"], 2: ["Partly cloudy", "⛅", "cloudy"], 3: ["Overcast", "☁️", "cloudy"],
  45: ["Fog", "🌫️", "fog"], 48: ["Freezing fog", "🌫️", "fog"],
  51: ["Light drizzle", "🌦️", "rain"], 53: ["Drizzle", "🌦️", "rain"], 55: ["Heavy drizzle", "🌧️", "rain"],
  56: ["Freezing drizzle", "🌧️", "rain"], 57: ["Freezing drizzle", "🌧️", "rain"],
  61: ["Light rain", "🌦️", "rain"], 63: ["Rain", "🌧️", "rain"], 65: ["Heavy rain", "🌧️", "rain"],
  66: ["Freezing rain", "🌧️", "rain"], 67: ["Freezing rain", "🌧️", "rain"],
  71: ["Light snow", "🌨️", "snow"], 73: ["Snow", "🌨️", "snow"], 75: ["Heavy snow", "❄️", "snow"], 77: ["Snow grains", "❄️", "snow"],
  80: ["Rain showers", "🌦️", "rain"], 81: ["Rain showers", "🌧️", "rain"], 82: ["Violent showers", "🌧️", "rain"],
  85: ["Snow showers", "🌨️", "snow"], 86: ["Snow showers", "🌨️", "snow"],
  95: ["Thunderstorm", "⛈️", "storm"], 96: ["Thunderstorm with hail", "⛈️", "storm"], 99: ["Thunderstorm with hail", "⛈️", "storm"],
};
const info = (code) => CODES[code] || ["Unknown", "❓", "cloudy"];

const $ = (id) => document.getElementById(id);
const els = {
  form: $("searchForm"), input: $("searchInput"), list: $("suggestions"), status: $("status"), weather: $("weather"),
  locate: $("locateBtn"), unitC: $("unitC"), unitF: $("unitF"),
};

let state = { place: null, data: null, unit: "C" };
try { state.unit = localStorage.getItem("unit") || "C"; } catch (e) {}

// ---------- helpers ----------
async function getJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}
const toUnit = (c) => Math.round(state.unit === "F" ? c * 9 / 5 + 32 : c);
const deg = (c) => `${toUnit(c)}°`;
const placeLabel = (p) => [p.name, p.admin1, p.country].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
function setStatus(msg, isError = false) {
  els.status.textContent = msg; els.status.hidden = !msg; els.status.classList.toggle("error", isError);
}

// ---------- API calls ----------
async function searchPlaces(query) {
  const data = await getJSON(`${GEO_URL}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
  return data.results || [];
}
async function fetchWeather({ latitude, longitude }) {
  const params = new URLSearchParams({
    latitude, longitude, timezone: "auto", forecast_days: 7,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
    hourly: "temperature_2m,weather_code,is_day,precipitation_probability",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
  });
  return getJSON(`${WEATHER_URL}?${params}`);
}
async function fetchAirQuality({ latitude, longitude }) {
  try {
    const d = await getJSON(`${AIR_URL}?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10`);
    return d.current;
  } catch { return null; }
}
async function reverseGeocode(latitude, longitude) {
  try {
    const d = await getJSON(`${REVERSE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
    return { name: d.city || d.locality || "Your location", admin1: d.principalSubdivision, country: d.countryName, latitude, longitude };
  } catch { return { name: "Your location", latitude, longitude }; }
}

// ---------- loading a place ----------
async function loadPlace(place) {
  setStatus("Loading weather…"); els.weather.hidden = true;
  try {
    [state.data, state.air] = await Promise.all([fetchWeather(place), fetchAirQuality(place)]);
    state.place = place;
    try { localStorage.setItem("lastPlace", JSON.stringify(place)); } catch (e) {}
    render(); setStatus("");
  } catch (err) {
    setStatus("Couldn't load the weather. Check your connection and try again.", true);
  }
}

function useMyLocation() {
  if (!navigator.geolocation) return setStatus("Your browser doesn't support location. Search for a city instead.", true);
  setStatus("Finding your location…");
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => loadPlace(await reverseGeocode(coords.latitude, coords.longitude)),
    () => { setStatus("Location access was blocked. Showing a default city — search to change it.", true); loadPlace(DEFAULT_PLACE); },
    { timeout: 10000 }
  );
}

// ---------- rendering ----------
function render() {
  const { current, hourly, daily, utc_offset_seconds } = state.data;
  const [label, icon, theme] = info(current.weather_code);
  const night = current.is_day === 0;
  document.body.dataset.theme = theme === "clear" ? (night ? "clear-night" : "clear-day") : theme;

  $("place").textContent = placeLabel(state.place);
  $("dateTime").textContent = new Date(current.time).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" }) + " (local time)";
  $("condition").textContent = label;
  $("icon").textContent = night && theme === "clear" ? "🌙" : icon;
  $("temp").textContent = deg(current.temperature_2m);
  $("feels").textContent = deg(current.apparent_temperature);
  $("humidity").textContent = `${current.relative_humidity_2m}%`;
  $("wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  const time = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  $("sunrise").textContent = time(daily.sunrise[0]);
  $("sunset").textContent = time(daily.sunset[0]);

  // next 24 hours, starting from the current hour
  const start = Math.max(0, hourly.time.findIndex((t) => t >= current.time.slice(0, 13)));
  $("hourly").innerHTML = hourly.time.slice(start, start + 24).map((t, i) => {
    const idx = start + i;
    const h = new Date(t).toLocaleTimeString("en-US", { hour: "numeric" });
    return `<div class="hour"><div>${i === 0 ? "Now" : h}</div><div class="i">${info(hourly.weather_code[idx])[1]}</div><strong>${deg(hourly.temperature_2m[idx])}</strong></div>`;
  }).join("");

  $("daily").innerHTML = daily.time.map((d, i) => {
    const name = i === 0 ? "Today" : new Date(d + "T00:00").toLocaleDateString("en-US", { weekday: "short" });
    const [desc, ic] = info(daily.weather_code[i]);
    return `<li class="day"><span>${name}</span><span class="i">${ic}</span>
      <span><span class="desc">${desc}</span> <span class="rain">${daily.precipitation_probability_max[i] ?? 0}% rain</span></span>
      <span class="range">${deg(daily.temperature_2m_max[i])} <span>${deg(daily.temperature_2m_min[i])}</span></span></li>`;
  }).join("");

  renderRain(start);
  renderAir();
  renderFavButton();
  els.weather.hidden = false;
}

function renderRain(start) {
  const { time, precipitation_probability: p } = state.data.hourly;
  $("rainChart").innerHTML = time.slice(start, start + 24).map((t, i) => {
    const v = p[start + i] ?? 0;
    const h = new Date(t).toLocaleTimeString("en-US", { hour: "numeric" }).replace(" ", "").toLowerCase();
    return `<div class="rain-bar" title="${v}% at ${h}"><i style="height:${v * 0.65}%"></i><span>${i % 3 === 0 ? h : "&nbsp;"}</span></div>`;
  }).join("");
}

function renderAir() {
  const a = state.air;
  if (!a || a.us_aqi == null) { $("aqi").innerHTML = '<p class="muted">Air quality data unavailable for this location.</p>'; return; }
  const bands = [[50, "Good", "#7bd88f"], [100, "Moderate", "#f2d75b"], [150, "Unhealthy for sensitive groups", "#f5a65b"],
                 [200, "Unhealthy", "#ef6f6c"], [300, "Very unhealthy", "#b784d9"], [Infinity, "Hazardous", "#c0475f"]];
  const [, text, color] = bands.find(([max]) => a.us_aqi <= max);
  $("aqi").innerHTML = `<div class="aqi-num">${Math.round(a.us_aqi)}</div>
    <div><span class="aqi-badge" style="background:${color}">${text}</span>
    <small>PM2.5: ${a.pm2_5} µg/m³ · PM10: ${a.pm10} µg/m³ (US AQI)</small></div>`;
}

// ---------- favorites ----------
let favorites = [];
try { favorites = JSON.parse(localStorage.getItem("favorites")) || []; } catch (e) {}
const keyOf = (p) => `${p.latitude.toFixed(2)},${p.longitude.toFixed(2)}`;
const isFav = () => state.place && favorites.some((f) => keyOf(f) === keyOf(state.place));
function saveFavs() {
  try { localStorage.setItem("favorites", JSON.stringify(favorites)); } catch (e) {}
  renderFavorites(); renderFavButton();
}
function renderFavButton() {
  const on = isFav();
  $("favBtn").textContent = on ? "★" : "☆";
  $("favBtn").setAttribute("aria-pressed", on);
  $("favBtn").setAttribute("aria-label", on ? "Remove city from favorites" : "Save city to favorites");
}
function renderFavorites() {
  $("favorites").innerHTML = favorites.map((f, i) =>
    `<li><button type="button" data-go="${i}">${f.name}</button><button type="button" class="remove" data-rm="${i}" aria-label="Remove ${f.name}">✕</button></li>`).join("");
}
$("favorites").addEventListener("click", (e) => {
  const go = e.target.dataset.go, rm = e.target.dataset.rm;
  if (go !== undefined) loadPlace(favorites[go]);
  if (rm !== undefined) { favorites.splice(rm, 1); saveFavs(); }
});
$("favBtn").addEventListener("click", () => {
  if (!state.place) return;
  if (isFav()) favorites = favorites.filter((f) => keyOf(f) !== keyOf(state.place));
  else favorites.push(state.place);
  saveFavs();
});

// ---------- search + suggestions ----------
let debounce;
els.input.addEventListener("input", () => {
  clearTimeout(debounce);
  const q = els.input.value.trim();
  if (q.length < 2) { els.list.hidden = true; return; }
  debounce = setTimeout(async () => {
    try {
      const results = await searchPlaces(q);
      els.list.innerHTML = results.map((p, i) => `<li data-i="${i}" role="option">${placeLabel(p)}</li>`).join("");
      els.list._results = results; els.list.hidden = !results.length;
    } catch { els.list.hidden = true; }
  }, 300);
});
els.list.addEventListener("click", (e) => {
  const li = e.target.closest("li"); if (!li) return;
  pick(els.list._results[li.dataset.i]);
});
els.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = els.input.value.trim(); if (!q) return;
  setStatus("Searching…");
  try {
    const results = await searchPlaces(q);
    if (!results.length) return setStatus(`No city found for "${q}". Check the spelling or try a nearby city.`, true);
    pick(results[0]);
  } catch { setStatus("Search failed. Check your connection and try again.", true); }
});
document.addEventListener("click", (e) => { if (!els.form.contains(e.target)) els.list.hidden = true; });
function pick(place) { els.list.hidden = true; els.input.value = ""; loadPlace(place); }

// ---------- units + location ----------
function setUnit(u) {
  state.unit = u;
  try { localStorage.setItem("unit", u); } catch (e) {}
  els.unitC.classList.toggle("active", u === "C"); els.unitF.classList.toggle("active", u === "F");
  els.unitC.setAttribute("aria-pressed", u === "C"); els.unitF.setAttribute("aria-pressed", u === "F");
  if (state.data) render();
}
els.unitC.addEventListener("click", () => setUnit("C"));
els.unitF.addEventListener("click", () => setUnit("F"));
els.locate.addEventListener("click", useMyLocation);

// ---------- start ----------
renderFavorites();
setUnit(state.unit);
let saved = null;
try { saved = JSON.parse(localStorage.getItem("lastPlace")); } catch (e) {}
saved ? loadPlace(saved) : useMyLocation();
