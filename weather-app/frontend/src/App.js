import React, { useState, useRef } from 'react'; //імпортуєм реакт, юзстейт для стану та юзреф для зберігання кешу
import axios from 'axios'; //аксіос-бібліотека для хттп-запитів до апі

function App() {
  const [city, setCity] = useState('');
  const [weather, setWeather] = useState(null);
  const [error, setError] = useState('');
  const [source, setSource] = useState('');

  // Кеш у вигляді об'єкта { [city]: { data, timestamp } }
  const cacheRef = useRef({});

  const API_KEY = 'f5b250bddc249b2685ffa5545a3a0081';

  // Час життя кешу — 10 хвилин (600000 мс)
  const CACHE_LIFETIME = 10 * 60 * 1000;

  const getWeather = async () => {
    setError('');
    setWeather(null);
    setSource('');

    const cityKey = city.trim().toLowerCase();
    if (!cityKey) {
      setError('Введіть назву міста');
      return;
    }

    const cached = cacheRef.current[cityKey];

    // Перевіряємо, чи є кеш і чи він не застарів
    if (cached) {
      const isCacheValid = (Date.now() - cached.timestamp) < CACHE_LIFETIME;
      if (isCacheValid) {
        setWeather(cached.data);
        setSource('cache (локальний, фронтенд)');
        return;
      }
    }

    try {
      const res = await axios.get(
        `https://api.openweathermap.org/data/2.5/weather?q=${cityKey}&appid=${API_KEY}&units=metric&lang=ua`
      );

      // Зберігаємо у кеш з поточним часом
      cacheRef.current[cityKey] = {
        data: res.data,
        timestamp: Date.now(),
      };

      setWeather(res.data);
      setSource('api (OpenWeather)');
    } catch (err) {
      setError('Місто не знайдено або сталася помилка');
    }
  };

  return (
    <div style={{ textAlign: 'center', paddingTop: 50 }}>
      <h1>Погода з кешем і таймером 10 хвилин</h1>
      <input
        type="text"
        placeholder="Введіть місто"
        value={city}
        onChange={(e) => setCity(e.target.value)}
        style={{ padding: 8, width: 200 }}
      />
      <button onClick={getWeather} style={{ marginLeft: 8, padding: '8px 12px' }}>
        Дізнатися погоду
      </button>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      {source && <p>Джерело даних: {source}</p>}

      {weather && (
        <div style={{ marginTop: 20 }}>
          <h2>
            {weather.name}, {weather.sys?.country}
          </h2>
          <p>Температура: {weather.main?.temp}°C</p>
          <p>Відчувається як: {weather.main?.feels_like}°C</p>
          <p>Опис: {weather.weather?.[0]?.description}</p>
          <p>Вітер: {weather.wind?.speed} м/с</p>
        </div>
      )}
    </div>
  );
}

export default App;
