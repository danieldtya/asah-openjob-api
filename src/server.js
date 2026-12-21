import 'dotenv/config';
import createApp from './app.js';
import CacheService from './cache/CacheService.js';
import ProducerService from './mq/ProducerService.js';

const host = process.env.HOST || 'localhost';
const port = Number(process.env.PORT) || 3000;

const cacheService = new CacheService();
const producerService = new ProducerService();

const app = createApp({ cacheService, producerService });

app.listen(port, host, () => {
  console.log(`Server berjalan pada http://${host}:${port}`);
});

// Koneksi Redis dibuka di latar belakang: jika Redis mati, API tetap jalan tanpa cache.
cacheService.connect();
