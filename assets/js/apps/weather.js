// Weather App
window.AppRegistry = window.AppRegistry || {};
window.AppRegistry['weather'] = {
  _intervals: {},

  init(bodyEl, winId) {
    const useCelsius = localStorage.getItem('rastaman-weather-unit') !== 'F';

    bodyEl.innerHTML = `
      <div class="weather-app" id="weather-${winId}">
        <div class="weather-loading">Fetching weather data...</div>
      </div>
    `;

    this._injectStyles();
    this._fetchWeather(bodyEl, winId, useCelsius);

    // Refresh every 10 minutes
    this._intervals[winId] = setInterval(() => {
      const unit = localStorage.getItem('rastaman-weather-unit') !== 'F';
      this._fetchWeather(bodyEl, winId, unit);
    }, 600000);
  },

  _fetchWeather(bodyEl, winId, useCelsius) {
    const doFetch = (lat, lon, locationName) => {
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`)
        .then(r => r.json())
        .then(data => this._render(bodyEl, winId, data, useCelsius, locationName))
        .catch(() => {
          const container = bodyEl.querySelector(`#weather-${winId}`);
          if (container) container.innerHTML = '<div class="weather-loading">Failed to fetch weather data. Try again later.</div>';
        });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => doFetch(pos.coords.latitude.toFixed(2), pos.coords.longitude.toFixed(2), 'Current Location'),
        () => doFetch(51.5, -0.1, 'London, UK'),
        { timeout: 5000 }
      );
    } else {
      doFetch(51.5, -0.1, 'London, UK');
    }
  },

  _render(bodyEl, winId, data, useCelsius, locationName) {
    const container = bodyEl.querySelector(`#weather-${winId}`);
    if (!container) return;

    const current = data.current_weather;
    const daily = data.daily;
    const tempC = current.temperature;
    const tempDisplay = useCelsius ? `${Math.round(tempC)}` : `${Math.round(tempC * 9 / 5 + 32)}`;
    const unit = useCelsius ? 'C' : 'F';
    const icon = this._weatherIcon(current.weathercode);
    const desc = this._weatherDesc(current.weathercode);
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    let forecastHTML = '';
    const count = Math.min(daily.time.length, 7);
    for (let i = 0; i < count; i++) {
      const date = new Date(daily.time[i] + 'T00:00:00');
      const dayName = i === 0 ? 'Today' : dayNames[date.getDay()];
      const hi = useCelsius ? Math.round(daily.temperature_2m_max[i]) : Math.round(daily.temperature_2m_max[i] * 9 / 5 + 32);
      const lo = useCelsius ? Math.round(daily.temperature_2m_min[i]) : Math.round(daily.temperature_2m_min[i] * 9 / 5 + 32);
      const fIcon = this._weatherIcon(daily.weathercode[i]);

      forecastHTML += `
        <div class="forecast-day">
          <div class="forecast-day-name">${dayName}</div>
          <div class="forecast-icon">${fIcon}</div>
          <div class="forecast-temp">
            <span class="forecast-hi">${hi}°</span>
            <span class="forecast-lo">${lo}°</span>
          </div>
        </div>
      `;
    }

    container.innerHTML = `
      <div class="weather-current">
        <div class="weather-icon">${icon}</div>
        <div class="weather-temp">${tempDisplay}°<span class="weather-unit" id="weather-unit-toggle-${winId}">${unit}</span></div>
        <div class="weather-desc">${desc}</div>
        <div class="weather-location">${locationName}</div>
        <div class="weather-details">
          <span>Wind: ${current.windspeed} km/h</span>
        </div>
      </div>
      <div class="weather-forecast">
        ${forecastHTML}
      </div>
    `;

    // Unit toggle
    const unitToggle = container.querySelector(`#weather-unit-toggle-${winId}`);
    if (unitToggle) {
      unitToggle.style.cursor = 'pointer';
      unitToggle.title = 'Click to toggle °C / °F';
      unitToggle.addEventListener('click', () => {
        const newCelsius = !useCelsius;
        localStorage.setItem('rastaman-weather-unit', newCelsius ? 'C' : 'F');
        this._fetchWeather(bodyEl, winId, newCelsius);
      });
    }
  },

  _weatherIcon(code) {
    if (code === 0) return '☀️';
    if (code >= 1 && code <= 3) return '⛅';
    if (code >= 45 && code <= 48) return '🌫️';
    if (code >= 51 && code <= 55) return '🌦️';
    if (code >= 56 && code <= 57) return '🌧️';
    if (code >= 61 && code <= 65) return '🌧️';
    if (code >= 66 && code <= 67) return '🌧️';
    if (code >= 71 && code <= 77) return '❄️';
    if (code >= 80 && code <= 82) return '🌦️';
    if (code >= 85 && code <= 86) return '🌨️';
    if (code >= 95 && code <= 99) return '⛈️';
    return '🌤️';
  },

  _weatherDesc(code) {
    if (code === 0) return 'Clear sky';
    if (code === 1) return 'Mainly clear';
    if (code === 2) return 'Partly cloudy';
    if (code === 3) return 'Overcast';
    if (code >= 45 && code <= 48) return 'Foggy';
    if (code >= 51 && code <= 55) return 'Drizzle';
    if (code >= 56 && code <= 57) return 'Freezing drizzle';
    if (code >= 61 && code <= 63) return 'Rain';
    if (code >= 65 && code <= 67) return 'Heavy rain';
    if (code >= 71 && code <= 75) return 'Snowfall';
    if (code >= 77) return 'Snow grains';
    if (code >= 80 && code <= 82) return 'Rain showers';
    if (code >= 85 && code <= 86) return 'Snow showers';
    if (code >= 95 && code <= 99) return 'Thunderstorm';
    return 'Unknown';
  },

  _stylesInjected: false,
  _injectStyles() {
    if (this._stylesInjected) return;
    this._stylesInjected = true;

    const style = document.createElement('style');
    style.textContent = `
      .weather-app {
        height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--window-bg, #1a1a2e);
        color: var(--text-primary, #e0e0e0);
        font-family: inherit;
        overflow-y: auto;
      }
      .weather-loading {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 100%;
        opacity: 0.5;
        font-size: 0.95em;
      }
      .weather-current {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 32px 20px 24px;
        gap: 4px;
      }
      .weather-icon {
        font-size: 4em;
        line-height: 1;
        margin-bottom: 8px;
        filter: drop-shadow(0 2px 8px rgba(0,0,0,0.3));
      }
      .weather-temp {
        font-size: 3.2em;
        font-weight: 700;
        letter-spacing: -2px;
        line-height: 1;
      }
      .weather-unit {
        font-size: 0.4em;
        font-weight: 400;
        opacity: 0.6;
        vertical-align: super;
        margin-left: 2px;
        transition: opacity 0.15s;
      }
      .weather-unit:hover {
        opacity: 1;
        text-decoration: underline;
      }
      .weather-desc {
        font-size: 1.1em;
        opacity: 0.7;
        margin-top: 4px;
      }
      .weather-location {
        font-size: 0.85em;
        opacity: 0.45;
        margin-top: 2px;
      }
      .weather-details {
        font-size: 0.8em;
        opacity: 0.4;
        margin-top: 8px;
      }
      .weather-forecast {
        display: flex;
        justify-content: space-around;
        padding: 16px 12px 20px;
        border-top: 1px solid rgba(255,255,255,0.08);
        margin-top: auto;
        gap: 4px;
        flex-wrap: wrap;
      }
      .forecast-day {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        min-width: 48px;
        padding: 8px 4px;
        border-radius: 10px;
        transition: background 0.15s;
      }
      .forecast-day:hover {
        background: rgba(255,255,255,0.05);
      }
      .forecast-day-name {
        font-size: 0.75em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        opacity: 0.6;
      }
      .forecast-icon {
        font-size: 1.4em;
        line-height: 1;
      }
      .forecast-temp {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        font-size: 0.8em;
      }
      .forecast-hi {
        font-weight: 600;
      }
      .forecast-lo {
        opacity: 0.45;
      }

      @media (max-width: 500px) {
        .weather-current { padding: 20px 12px 16px; }
        .weather-icon { font-size: 3em; }
        .weather-temp { font-size: 2.4em; }
        .forecast-day { min-width: 40px; }
      }
    `;
    document.head.appendChild(style);
  },

  destroy(winId) {
    if (this._intervals[winId]) {
      clearInterval(this._intervals[winId]);
      delete this._intervals[winId];
    }
  }
};
