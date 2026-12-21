import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { InvariantError, NotFoundError } from '../exceptions/index.js';

// 13 field: data lamaran + ringkasan pelamar, lowongan, dan perusahaan
const APPLICATION_FIELDS = `
  a.id, a.user_id, u.name AS user_name, u.email AS user_email,
  a.job_id, j.title AS job_title, j.job_type, j.location_type,
  j.company_id, c.name AS company_name,
  a.status, a.created_at, a.updated_at`;

const APPLICATION_JOINS = `
  FROM applications a
  JOIN users u ON u.id = a.user_id
  JOIN jobs j ON j.id = a.job_id
  JOIN companies c ON c.id = j.company_id`;

const SELECT_APPLICATIONS = `SELECT ${APPLICATION_FIELDS} ${APPLICATION_JOINS}`;

// 15 field untuk halaman profil kandidat: ditambah kota dan status lowongan
// (apakah lowongan yang dilamar masih dibuka)
const SELECT_PROFILE_APPLICATIONS = `
  SELECT ${APPLICATION_FIELDS}, j.location_city, j.status AS job_status
  ${APPLICATION_JOINS}`;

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
      text: `INSERT INTO applications (id, user_id, job_id, status) VALUES ($1, $2, $3, $4)
             RETURNING id, user_id, job_id, status`,
      values: [id, userId, jobId, status],
    });
    return result.rows[0];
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

  async getProfileApplications(userId) {
    const result = await pool.query({
      text: `${SELECT_PROFILE_APPLICATIONS} WHERE a.user_id = $1 ORDER BY a.created_at DESC`,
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
      text: `UPDATE applications SET status = $1, updated_at = current_timestamp WHERE id = $2
             RETURNING id, user_id, job_id`,
      values: [status, id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal memperbarui lamaran. Id tidak ditemukan');
    }
    // user_id dan job_id dibutuhkan controller untuk menghapus cache daftar lamaran
    return result.rows[0];
  }

  async deleteApplicationById(id) {
    const result = await pool.query({
      text: 'DELETE FROM applications WHERE id = $1 RETURNING id, user_id, job_id',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus lamaran. Id tidak ditemukan');
    }
    return result.rows[0];
  }
}
