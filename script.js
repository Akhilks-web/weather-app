var app = document.getElementById("app");
var input = document.getElementById("search");

// Pick an emoji for the weather code
function getIcon(code) {
  if (code >= 95) return "⛈️";
  if (code >= 71) return "❄️";
  if (code >= 51) return "🌧️";
  if (code >= 2) return "☁️";
  return "☀️";
}

// When Enter is pressed, find the city and load its weather
input.addEventListener("keydown", async function (e) {
  if (e.key != "Enter") return;
  var response = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + input.value + "&count=1");
  var data = await response.json();
  if (data.results) {
    loadWeather(data.results[0].latitude, data.results[0].longitude, data.results[0].name);
  } else {
    app.innerHTML = '<div class="glass wide error"><p>City not found.</p></div>';
  }
});

// Get the weather and show it on the page
async function loadWeather(lat, lon, name) {
  var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&timezone=auto&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum";
  var response = await fetch(url);
  var data = await response.json();
  var now = data.current;
  var daily = data.daily;

  // One row for each day
  var days = "";
  for (var i = 0; i < daily.time.length; i++) {
    days = days + '<div style="display:flex;justify-content:space-between;padding:8px 0">' +
      '<span>' + new Date(daily.time[i]).toDateString().slice(0, 3) + '</span>' +
      '<span>' + getIcon(daily.weather_code[i]) + '</span>' +
      '<span>' + Math.round(daily.temperature_2m_min[i]) + '° / ' + Math.round(daily.temperature_2m_max[i]) + '°</span>' +
      '</div>';
  }

  app.innerHTML =
    '<section class="glass hero">' +
      '<div class="city">' + name + '</div>' +
      '<div style="font-size:90px">' + getIcon(now.weather_code) + '</div>' +
      '<div class="temp">' + Math.round(now.temperature_2m) + '°</div>' +
    '</section>' +
    '<section class="tiles">' +
      '<div class="glass tile"><span>Humidity</span><b>' + now.relative_humidity_2m + '%</b></div>' +
      '<div class="glass tile"><span>Wind</span><b>' + now.wind_speed_10m + ' km/h</b></div>' +
      '<div class="glass
