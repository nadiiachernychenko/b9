require('dotenv').config(); // читаємо .env
const axios = require('axios');
const NodeCache = require('node-cache');
const cors = require('cors');

// ----------------- Налаштування -----------------
const app = express();
const PORT = process.env.PORT || 5000;

// Створюємо кеш: stdTTL — час життя запису у секундах (10 хв = 600s)
// checkperiod — як часто node-cache перевіряє застарілі ключі
const cache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

app.use(cors()); // даємо доступ з фронтенду (в продакшн краще обмежити origin)

const API_KEY = process.env.OPENWEATHER_API_KEY;
if (!API_KEY) {
  console.warn('⚠️ OPENWEATHER_API_KEY не встановлено. Додай у файл .env');
}

// Простий health-check
app.get('/ping', (req, res) => {
  return res.json({ status: 'ok' });
});

// Основний endpoint для погоди
app.get('/weather', async (req, res) => {
  // 1) Витягаємо параметр city
  const cityRaw = req.query.city;
  if (!cityRaw) {
    return res.status(400).json({ error: "Параметр 'city' обов'язковий" });
  }

  // Нормалізуємо ключ кеша: приводимо до нижнього регістру і прибираємо пробіли
  const city = cityRaw.trim().toLowerCase();
  const cacheKey = `weather:${city}`; // уникаємо колізій з іншими типами кешу

  // 2) Перевіряємо кеш
  const cached = cache.get(cacheKey);
  if (cached) {
    // Якщо є — віддаємо швидко
    console.log(`🟢 Cache HIT — ${cacheKey}`);
    return res.json({ source: 'cache', data: cached });
  }

  // 3) Якщо немає у кеші — робимо запит до OpenWeather
  try {
    console.log(`🔴 Cache MISS — звертаємось у OpenWeather для ${city}`);

    const response = await axios.get('https://api.openweathermap.org/data/2.5/weather', {
      params: {
        q: city,
        appid: API_KEY,
        units: 'metric',
        lang: 'ua',
      },
      timeout: 5000, // таймаут 5 сек
    });

    // 4) Зберігаємо у кеш
    cache.set(cacheKey, response.data);

    // 5) Віддаємо дані назад клієнту
    return res.json({ source: 'api', data: response.data });
  } catch (err) {
    // Обробляємо помилки: якщо місто не знайдено, OpenWeather поверне 404
    console.error('Error fetching weather:', err.message);
    const status = err.response?.status || 500;
    const message = err.response?.data?.message || 'Не вдалося отримати дані про погоду';
    return res.status(status).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend запущено: http://localhost:${PORT}`);
});