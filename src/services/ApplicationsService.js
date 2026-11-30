import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { InvariantError, NotFoundError } from '../exceptions/index.js';

const SELECT_APPLICATIONS = `
  SELECT a.id, a.user_id, u.name AS user_name, a.job_id, j.title AS job_title,
         c.name AS company_name, a.status, a.created_at, a.updated_at
  FROM applications a
  JOIN users u ON u.id = a.user_id
  JOIN jobs j ON j.id = a.job_id
  JOIN companies c ON c.id = j.company_id`;

export default class ApplicationsService {
  constructor(jobsService) {
    this._jobsService = jobsService;
  }

  async addApplication({ userId, jobId, status }) {
    const job = await this._jobsService.getJobById(jobId);
    if (job.status !== 'open') {
      throw new InvariantError('Lowongan pekerjaan sudah ditutup');
    }

    const existing = await pool.query({
      text: 'SELECT id FROM applications WHERE user_id = $1 AND job_id = $2',
      values: [userId, jobId],
    });
    if (existing.rowCount) {
      throw new InvariantError('Anda sudah melamar lowongan ini');
    }

    const id = `application-${nanoid(16)}`;
    const result = await pool.query({
      text: 'INSERT INTO applications (id, user_id, job_id, status) VALUES ($1, $2, $3, $4) RETURNING id',
      values: [id, userId, jobId, status],
    });
    return result.rows[0].id;
  }

  async getApplications() {
    const result = await pool.query(`${SELECT_APPLICATIONS} ORDER BY a.created_at DESC`);
    return result.rows;
  }

  async getApplicationById(id) {
    const result = await pool.query({
      text: `${SELECT_APPLICATIONS} WHERE a.id = $1`,
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Lamaran tidak ditemukan');
    }
    return result.rows[0];
  }

  async getApplicationsByUserId(userId) {
    const result = await pool.query({
      text: `${SELECT_APPLICATIONS} WHERE a.user_id = $1 ORDER BY a.created_at DESC`,
      values: [userId],
    });
    return result.rows;
  }

  async getApplicationsByJobId(jobId) {
    const result = await pool.query({
      text: `${SELECT_APPLICATIONS} WHERE a.job_id = $1 ORDER BY a.created_at DESC`,
      values: [jobId],
    });
    return result.rows;
  }

  async editApplicationStatusById(id, status) {
    const result = await pool.query({
      text: 'UPDATE applications SET status = $1, updated_at = current_timestamp WHERE id = $2 RETURNING id',
      values: [status, id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal memperbarui lamaran. Id tidak ditemukan');
    }
  }

  async deleteApplicationById(id) {
    const result = await pool.query({
      text: 'DELETE FROM applications WHERE id = $1 RETURNING id',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus lamaran. Id tidak ditemukan');
    }
  }
}
