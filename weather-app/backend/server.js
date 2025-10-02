require('dotenv').config(); 
const axios = require('axios');
const NodeCache = require('node-cache');
const cors = require('cors');


const app = express();
const PORT = process.env.PORT || 5000;



const cache = new NodeCache({ stdTTL: 600, checkperiod: 120 });

app.use(cors()); 

const API_KEY = process.env.OPENWEATHER_API_KEY;
if (!API_KEY) {
  console.warn('⚠️ OPENWEATHER_API_KEY не встановлено. Додай у файл .env');
}


app.get('/ping', (req, res) => {
  return res.json({ status: 'ok' });
});


app.get('/weather', async (req, res) => {
 
  const cityRaw = req.query.city;
  if (!cityRaw) {
    return res.status(400).json({ error: "Параметр 'city' обов'язковий" });
  }

  
  const city = cityRaw.trim().toLowerCase();
  const cacheKey = `weather:${city}`; 


  const cached = cache.get(cacheKey);
  if (cached) {
    
    console.log(`🟢 Cache HIT — ${cacheKey}`);
    return res.json({ source: 'cache', data: cached });
  }

 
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

   
    cache.set(cacheKey, response.data);

    
    return res.json({ source: 'api', data: response.data });
  } catch (err) {
   
    console.error('Error fetching weather:', err.message);
    const status = err.response?.status || 500;
    const message = err.response?.data?.message || 'Не вдалося отримати дані про погоду';
    return res.status(status).json({ error: message });
  }
});

app.listen(PORT, () => {
  console.log(`Backend запущено: http://localhost:${PORT}`);
});
