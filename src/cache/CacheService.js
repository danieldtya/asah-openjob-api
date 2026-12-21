import { createClient } from 'redis';

const DEFAULT_TTL = 60 * 60; // 1 jam (dalam detik)

// Penamaan key cache dikumpulkan di satu tempat agar tidak salah ketik
// antara tempat menyimpan dan tempat menghapus (invalidasi).
export const cacheKeys = {
  company: (id) => `companies:${id}`,
  user: (id) => `users:${id}`,
  application: (id) => `applications:${id}`,
  applicationsByUser: (userId) => `applications:user:${userId}`,
  applicationsByJob: (jobId) => `applications:job:${jobId}`,
  bookmarksByUser: (userId) => `bookmarks:user:${userId}`,
};

export default class CacheService {
  constructor() {
    this._client = createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT) || 6379,
      },
      // perintah langsung gagal saat Redis putus, bukan mengantre tanpa batas
      disableOfflineQueue: true,
    });

    this._client.on('error', (error) => {
      console.error('[Redis]', error.message);
    });
  }

  async connect() {
    try {
      await this._client.connect();
      console.log('[Redis] terhubung');
    } catch (error) {
      console.error('[Redis] gagal terhubung, API tetap berjalan tanpa cache:', error.message);
    }
  }

  async get(key) {
    if (!this._client.isReady) return null;
    try {
      const value = await this._client.get(key);
      return value === null ? null : JSON.parse(value);
    } catch (error) {
      console.error('[Redis] get gagal:', error.message);
      return null;
    }
  }

  async set(key, value, ttl = DEFAULT_TTL) {
    if (!this._client.isReady) return;
    try {
      await this._client.set(key, JSON.stringify(value), { EX: ttl });
    } catch (error) {
      console.error('[Redis] set gagal:', error.message);
    }
  }

  async delete(...keys) {
    if (!this._client.isReady || keys.length === 0) return;
    try {
      await this._client.del(keys);
    } catch (error) {
      console.error('[Redis] delete gagal:', error.message);
    }
  }

  // Pola cache-aside: ambil dari cache; jika tidak ada, ambil dari database
  // lewat fetcher lalu simpan ke cache. "source" dipakai untuk header X-Data-Source.
  async getOrSet(key, fetcher, ttl = DEFAULT_TTL) {
    const cached = await this.get(key);
    if (cached !== null) {
      return { data: cached, source: 'cache' };
    }

    const data = await fetcher();
    await this.set(key, data, ttl);
    return { data, source: 'database' };
  }
}
