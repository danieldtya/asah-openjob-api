import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { InvariantError, NotFoundError } from '../exceptions/index.js';

// 18 field: data bookmark + detail lowongan yang disimpan, agar client bisa
// menampilkan daftar bookmark tanpa request tambahan ke /jobs/:id
const SELECT_BOOKMARKS = `
  SELECT b.id, b.user_id, b.job_id, b.created_at,
         j.title AS job_title, j.description AS job_description, j.job_type,
         j.experience_level, j.location_type, j.location_city,
         j.salary_min, j.salary_max, j.is_salary_visible, j.status AS job_status,
         j.company_id, c.name AS company_name, j.category_id, cat.name AS category_name
  FROM bookmarks b
  JOIN jobs j ON j.id = b.job_id
  JOIN companies c ON c.id = j.company_id
  JOIN categories cat ON cat.id = j.category_id`;

export default class BookmarksService {
  constructor(jobsService) {
    this._jobsService = jobsService;
  }

  async addBookmark(userId, jobId) {
    await this._jobsService.getJobById(jobId);

    const existing = await pool.query({
      text: 'SELECT id FROM bookmarks WHERE user_id = $1 AND job_id = $2',
      values: [userId, jobId],
    });
    if (existing.rowCount) {
      throw new InvariantError('Lowongan ini sudah ada di bookmark Anda');
    }

    const id = `bookmark-${nanoid(16)}`;
    const result = await pool.query({
      text: 'INSERT INTO bookmarks (id, user_id, job_id) VALUES ($1, $2, $3) RETURNING id',
      values: [id, userId, jobId],
    });
    return result.rows[0].id;
  }

  async getBookmarkById(id, jobId, userId) {
    const result = await pool.query({
      text: `${SELECT_BOOKMARKS} WHERE b.id = $1 AND b.job_id = $2 AND b.user_id = $3`,
      values: [id, jobId, userId],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Bookmark tidak ditemukan');
    }
    return result.rows[0];
  }

  async getBookmarksByUserId(userId) {
    const result = await pool.query({
      text: `${SELECT_BOOKMARKS} WHERE b.user_id = $1 ORDER BY b.created_at DESC`,
      values: [userId],
    });
    return result.rows;
  }

  async deleteBookmark(userId, jobId) {
    const result = await pool.query({
      text: 'DELETE FROM bookmarks WHERE user_id = $1 AND job_id = $2 RETURNING id',
      values: [userId, jobId],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus bookmark. Bookmark tidak ditemukan');
    }
  }
}
