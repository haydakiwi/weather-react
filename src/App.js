import React, { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import "./index.css";

const API_KEY = process.env.REACT_APP_WEATHER_API_KEY;
const API_BASE = "https://api.openweathermap.org/data/2.5/";

function App() {
  const [query, setQuery] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);

  const [history, setHistory] = useState(() => {
    return JSON.parse(localStorage.getItem("weatherHistory")) || [];
  });

  const [favorites, setFavorites] = useState(() => {
    return JSON.parse(localStorage.getItem("weatherFavorites")) || [];
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isCelsius, setIsCelsius] = useState(true);

  // Save search history
  useEffect(() => {
    localStorage.setItem("weatherHistory", JSON.stringify(history));
  }, [history]);

  // Save favorite cities
  useEffect(() => {
    localStorage.setItem("weatherFavorites", JSON.stringify(favorites));
  }, [favorites]);

  // Fetch current weather and forecast
  const search = async (city) => {
    if (!city.trim()) return;

    setLoading(true);
    setError("");

    try {
      const currentResponse = await fetch(
        `${API_BASE}weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`,
      );

      if (!currentResponse.ok) {
        throw new Error(
          currentResponse.status === 404
            ? "City not found. Please try another city."
            : "Unable to retrieve weather data.",
        );
      }

      const currentData = await currentResponse.json();

      const forecastResponse = await fetch(
        `${API_BASE}forecast?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`,
      );

      if (!forecastResponse.ok) {
        throw new Error("Unable to retrieve forecast data.");
      }

      const forecastData = await forecastResponse.json();

      setWeather(currentData);
      setForecast(forecastData.list);

      // Save city to search history
      setHistory((previous) =>
        [
          city,
          ...previous.filter(
            (item) => item.toLowerCase() !== city.toLowerCase(),
          ),
        ].slice(0, 5),
      );

      setQuery("");
    } catch (err) {
      setError(err.message);
      setWeather(null);
      setForecast([]);
    } finally {
      setLoading(false);
    }
  };

  // Search form
  const handleSubmit = (event) => {
    event.preventDefault();
    search(query);
  };

  // Add or remove favorite city
  const toggleFavorite = (city) => {
    setFavorites((previous) =>
      previous.some((item) => item.toLowerCase() === city.toLowerCase())
        ? previous.filter((item) => item.toLowerCase() !== city.toLowerCase())
        : [...previous, city],
    );
  };

  // Check if current city is a favorite
  const isFavorite =
    weather &&
    favorites.some((city) => city.toLowerCase() === weather.name.toLowerCase());

  // Format date
  const formatDate = (date) => {
    return new Date(date * 1000).toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const convertTemp = (temp) => {
    return isCelsius ? Math.round(temp) : Math.round((temp * 9) / 5 + 32);
  };

  // Prepare forecast chart data
  // Use one forecast entry around noon for each day
  const chartData = forecast
    .filter((item) => item.dt_txt.includes("12:00:00"))
    .map((item) => ({
      day: new Date(item.dt * 1000).toLocaleDateString("en-US", {
        weekday: "short",
      }),
      temperature: Math.round(item.main.temp),
      humidity: item.main.humidity,
    }));

  return (
    <div className={weather && weather.main.temp > 16 ? "App warm" : "App"}>
      <main className="dashboard">
        <header className="header">
          <h1>Weather Dashboard</h1>
          <p>Weather information at a glance</p>
        </header>

        {/* Search */}
        <form className="search-box" onSubmit={handleSubmit}>
          <input
            type="text"
            className="search-bar"
            placeholder="Search for a city..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </form>

        {error && <div className="error-message">{error}</div>}

        {loading && <p className="loading">Loading weather data...</p>}

        {/* Current Weather */}
        {weather && !loading && (
          <>
            <section className="current-weather">
              <div className="location-box">
                <h2>
                  {weather.name}, {weather.sys.country}
                </h2>

                <p>{formatDate(weather.dt)}</p>
              </div>

              <div className="weather-box">
                <div className="temp">
                  {convertTemp(weather.main.temp)}°{isCelsius ? "C" : "F"}
                </div>

                <div className="unit-toggle">
                  <button
                    className={!isCelsius ? "active" : ""}
                    onClick={() => setIsCelsius(false)}
                  >
                    °F
                  </button>

                  <button
                    className={isCelsius ? "active" : ""}
                    onClick={() => setIsCelsius(true)}
                  >
                    °C
                  </button>
                </div>

                <div className="weather">{weather.weather[0].description}</div>

                <button
                  className="favorite-button"
                  onClick={() => toggleFavorite(weather.name)}
                >
                  {isFavorite ? "★ Remove Favorite" : "☆ Add Favorite"}
                </button>
              </div>

              <div className="weather-details">
                <div className="weather-card">
                  <h3>Feels Like</h3>
                  <p>{Math.round(weather.main.feels_like)}°C</p>
                </div>

                <div className="weather-card">
                  <h3>Humidity</h3>
                  <p>{weather.main.humidity}%</p>
                </div>

                <div className="weather-card">
                  <h3>Wind Speed</h3>
                  <p>{weather.wind.speed} m/s</p>
                </div>

                <div className="weather-card">
                  <h3>Pressure</h3>
                  <p>{weather.main.pressure} hPa</p>
                </div>
              </div>
            </section>

            {/* Five Day Forecast */}
            <section className="forecast-section">
              <h2>5-Day Temperature Forecast</h2>

              {chartData.length > 0 ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />

                      <XAxis dataKey="day" />

                      <YAxis unit="°C" domain={["auto", "auto"]} />

                      <Tooltip />

                      <Line
                        type="monotone"
                        dataKey="temperature"
                        name="Temperature"
                        stroke="#ffcc33"
                        strokeWidth={3}
                        activeDot={{ r: 7 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p>Forecast data is unavailable.</p>
              )}

              <div className="forecast-cards">
                {chartData.map((day, index) => (
                  <div className="forecast-card" key={index}>
                    <h3>{day.day}</h3>
                    <p>{day.temperature}°C</p>
                    <small>Humidity: {day.humidity}%</small>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {/* Search History */}
        <section className="saved-section">
          <h2>Recent Searches</h2>

          <div className="city-list">
            {history.length > 0 ? (
              history.map((city) => (
                <button key={city} onClick={() => search(city)}>
                  {city}
                </button>
              ))
            ) : (
              <p>No recent searches yet.</p>
            )}
          </div>
        </section>

        {/* Favorites */}
        <section className="saved-section">
          <h2>Favorite Cities ★</h2>

          <div className="city-list">
            {favorites.length > 0 ? (
              favorites.map((city) => (
                <button key={city} onClick={() => search(city)}>
                  ★ {city}
                </button>
              ))
            ) : (
              <p>No favorite cities yet.</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
