const app = document.getElementById("app");
const input = document.getElementById("search");
const list = document.getElementById("suggestions");
let cities = [];   // the current autocomplete results
let timer;         // used for debouncing

/* ---------- 1. Icons, names and themes ---------- */
const sun   = `<circle cx="32" cy="32" r="12" fill="#ffd54a"/><path d="M32 6v8M32 50v8M6 32h8M50 32h8M13 13l6 6M45 45l6 6M13 51l6-6M45 19l6-6" stroke="#ffd54a" stroke-width="4" stroke-linecap="round"/>`;
const moon  = `<path d="M46 40A18 18 0 1 1 28 12a14 14 0 0 0 18 28z" fill="#dfe7ff"/>`;
const cloud = `<path d="M18 48h28a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-2 23z" fill="#e8eef7"/>`;
const rain  = `<path d="M22 53l-3 7M33 53l-3 7M44 53l-3 7" stroke="#6ec1ff" stroke-width="4" stroke-linecap="round"/>`;
const snow  = `<g fill="#fff"><circle cx="22" cy="57" r="2.5"/><circle cx="33" cy="59" r="2.5"/><circle cx="44" cy="57" r="2.5"/></g>`;
const fog   = `<path d="M14 54h36M20 60h24" stroke="#cfd8e3" stroke-width="4" stroke-linecap="round"/>`;
const bolt  = `<path d="M34 44l-8 12h7l-3 8 11-14h-7z" fill="#ffd54a"/>`;

const names = { 0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Rime fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent showers",
  95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail" };

// Builds an SVG by stacking the pieces above, based on the weather code
function weatherIcon(code, isDay) {
  const sky = isDay ? sun : moon;
  let svg = code <= 1 ? sky : code === 2 ? `<g transform="translate(-4,-6) scale(.75)">${sky}</g>${cloud}` : cloud;
  if (code === 45 || code === 48) svg += fog;
  else if (code >= 95) svg += bolt;
  else if ((code >= 71 && code <= 77) || code === 85 || code === 86) svg += snow;
  else if (code >= 51) svg += rain;
  return `<svg viewBox="0 0 64 64" class="ico">${svg}</svg>`;
}

// Picks the page mood (storm and snow checked before rain on purpose)
function themeFor(code, isDay) {
  if (code >= 95) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 51) return "rain";
  if (!isDay) return "night";
  return code >= 2 ? "cloudy" : "clear";
}

const compass = deg => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];
const dayName = (date, i) => i === 0 ? "Today" : new Date(date + "T00:00").toLocaleDateString("en", { weekday: "short" });

/* ---------- 2. City autocomplete ---------- */
async function findCities(query) {
  if (query.trim().length < 2) return [];
  try {
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5`);
    return (await res.json()).results || [];
  } catch (err) {
    return [];
  }
}

input.addEventListener("input", () => {
  clearTimeout(timer); // debounce: only search 300ms after the user stops typing
  timer = setTimeout(async () => {
    const query = input.value;
    cities = await findCities(query);
    if (query !== input.value) return; // user kept typing, ignore this old answer
    list.innerHTML = cities.map((c, i) =>
      `<li data-i="${i}">${c.name}<small>${[c.admin1, c.country].filter(Boolean).join(", ")}</small></li>`).join("");
  }, 300);
});

input.addEventListener("keydown", async e => {
  if (e.key !== "Enter") return;
  clearTimeout(timer);
  const found = await findCities(input.value);
  found.length ? pickCity(found[0]) : showError(`We couldn't find "${input.value}". Check the spelling or try a nearby city.`);
});

list.addEventListener("click", e => {
  const item = e.target.closest("li");
  if (item) pickCity(cities[item.dataset.i]);
});
document.addEventListener("click", e => { if (!e.target.closest(".search")) list.innerHTML = ""; });

function pickCity(c) {
  input.value = c.name;
  list.innerHTML = "";
  loadWeather(c.latitude, c.longitude, c.name, [c.admin1, c.country].filter(Boolean).join(", "));
}

/* ---------- 3. Geolocation button ---------- */
document.getElementById("locate").addEventListener("click", () => {
  if (!navigator.geolocation) return showError("Your browser doesn't support location.");
  showSkeleton();
  navigator.geolocation.getCurrentPosition(
    pos => loadWeather(pos.coords.latitude, pos.coords.longitude, "Your location", "Based on your device"),
    () => showError("We couldn't get your location. Allow access, or search for a city instead.")
  );
});

/* ---------- 4. Fetch the weather ---------- */
async function loadWeather(lat, lon, name, place) {
  showSkeleton();
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&timezone=auto` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m,wind_direction_10m` +
    `&hourly=temperature_2m,weather_code,is_day,precipitation_probability` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Weather service error");
    render(await res.json(), name, place);
    localStorage.setItem("lastCity", JSON.stringify([lat, lon, name, place])); // remember for next visit
  } catch (err) {
    console.error(err);
    showError("We couldn't load the weather. Check your connection and try again.");
  }
}

/* ---------- 5. Update the screen ---------- */
const showSkeleton = () => app.innerHTML =
  `<div class="glass skeleton"></div>`.repeat(2) + `<div class="glass skeleton wide"></div>`.repeat(2);

const showError = message => app.innerHTML =
  `<div class="glass wide error"><div class="oops">🌪️</div><h2>Hmm, that didn't work</h2><p class="muted">${message}</p></div>`;

function render(w, name, place) {
  const { current: now, hourly: h, daily: d } = w;
  const isDay = now.is_day === 1;
  document.body.dataset.theme = themeFor(now.weather_code, isDay);

  // Next 24 hours, starting from the current hour
  const start = Math.max(0, h.time.findIndex(t => t.slice(0, 13) === now.time.slice(0, 13)));
  const hours = h.time.slice(start, start + 24).map((time, i) => {
    const j = start + i;
    return `<div class="hour"><span>${i === 0 ? "Now" : time.slice(11, 16)}</span>${weatherIcon(h.weather_code[j], h.is_day[j])}
            <b>${Math.round(h.temperature_2m[j])}°</b><small>💧${h.precipitation_probability[j]}%</small></div>`;
  }).join("");

  // 7 days, each with a temperature bar placed along the week's min-max range
  const low = Math.min(...d.temperature_2m_min), high = Math.max(...d.temperature_2m_max), range = high - low || 1;
  const days = d.time.map((date, i) => {
    const left = (d.temperature_2m_min[i] - low) / range * 100;
    const width = (d.temperature_2m_max[i] - d.temperature_2m_min[i]) / range * 100;
    return `<div class="day"><span>${dayName(date, i)}</span>${weatherIcon(d.weather_code[i], 1)}
            <small class="rain" title="${d.precipitation_sum[i]} mm of rain">💧${d.precipitation_probability_max[i]}%</small>
            <span class="muted">${Math.round(d.temperature_2m_min[i])}°</span>
            <div class="bar"><i style="left:${left}%;width:${width}%"></i></div>
            <b>${Math.round(d.temperature_2m_max[i])}°</b></div>`;
  }).join("");

  const when = new Date(now.time).toLocaleString("en", { weekday: "long", hour: "numeric", minute: "2-digit" });
  app.innerHTML = `
    <section class="glass hero">
      <div class="city">${name}</div><div class="muted">${place} · ${when}</div>
      ${weatherIcon(now.weather_code, isDay)}
      <div class="temp">${Math.round(now.temperature_2m)}°</div>
      <div>${names[now.weather_code] || "Mixed conditions"}</div>
      <div class="muted">H ${Math.round(d.temperature_2m_max[0])}° · L ${Math.round(d.temperature_2m_min[0])}°</div>
    </section>
    <section class="tiles">
      <div class="glass tile"><span>Feels like</span><b>${Math.round(now.apparent_temperature)}°</b></div>
      <div class="glass tile"><span>Humidity</span><b>${now.relative_humidity_2m}%</b></div>
      <div class="glass tile"><span>Wind speed</span><b>${now.wind_speed_10m} km/h</b></div>
      <div class="glass tile"><span>Wind from</span><b><i class="arrow" style="transform:rotate(${now.wind_direction_10m}deg)">↓</i> ${compass(now.wind_direction_10m)}</b></div>
      <div class="glass tile"><span>Rain chance</span><b>${d.precipitation_probability_max[0]}%</b></div>
      <div class="glass tile"><span>Rain today</span><b>${d.precipitation_sum[0]} mm</b></div>
    </section>
    <section class="glass wide"><h3>Next 24 hours</h3><div class="hours">${hours}</div></section>
    <section class="glass wide"><h3>7-day forecast</h3>${days}</section>`;
}

/* ---------- 6. Start: load the last city, or London the first time ---------- */
const last = JSON.parse(localStorage.getItem("lastCity") || "null");
last ? loadWeather(...last) : loadWeather(51.5074, -0.1278, "London", "England, United Kingdom");