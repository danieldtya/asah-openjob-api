import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { NotFoundError } from '../exceptions/index.js';

// Kolom job + nama perusahaan & kategori (JOIN) agar respons informatif.
const SELECT_JOBS = `
  SELECT j.id, j.company_id, c.name AS company_name, j.category_id, cat.name AS category_name,
         j.title, j.description, j.job_type, j.experience_level, j.location_type, j.location_city,
         j.salary_min, j.salary_max, j.is_salary_visible,
         j.status, j.created_at, j.updated_at
  FROM jobs j
  JOIN companies c ON c.id = j.company_id
  JOIN categories cat ON cat.id = j.category_id`;

// Versi ringkas untuk endpoint daftar (13 field): tanpa description dan timestamp.
const SELECT_JOB_LIST = `
  SELECT j.id, j.company_id, c.name AS company_name, j.category_id, cat.name AS category_name,
         j.title, j.job_type, j.experience_level, j.location_type, j.location_city,
         j.salary_min, j.salary_max, j.status
  FROM jobs j
  JOIN companies c ON c.id = j.company_id
  JOIN categories cat ON cat.id = j.category_id`;

const JOB_COLUMNS = [
  'company_id', 'category_id', 'title', 'description', 'job_type', 'experience_level',
  'location_type', 'location_city', 'salary_min', 'salary_max', 'is_salary_visible', 'status',
];

export default class JobsService {
  constructor(companiesService, categoriesService) {
    this._companiesService = companiesService;
    this._categoriesService = categoriesService;
  }

  async _verifyRelations({ company_id: companyId, category_id: categoryId }) {
    await this._companiesService.getCompanyById(companyId);
    await this._categoriesService.getCategoryById(categoryId);
  }

  async addJob(payload) {
    await this._verifyRelations(payload);

    const id = `job-${nanoid(16)}`;
    const values = JOB_COLUMNS.map((col) => payload[col] ?? null);
    const placeholders = JOB_COLUMNS.map((_, i) => `$${i + 2}`).join(', ');
    const result = await pool.query({
      text: `INSERT INTO jobs (id, ${JOB_COLUMNS.join(', ')}) VALUES ($1, ${placeholders}) RETURNING id`,
      values: [id, ...values],
    });
    return result.rows[0].id;
  }

  async getJobs({ title, companyName } = {}) {
    const conditions = [];
    const values = [];

    if (title) {
      values.push(`%${title}%`);
      conditions.push(`j.title ILIKE $${values.length}`);
    }
    if (companyName) {
      values.push(`%${companyName}%`);
      conditions.push(`c.name ILIKE $${values.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query({
      text: `${SELECT_JOB_LIST} ${where} ORDER BY j.created_at DESC`,
      values,
    });
    return result.rows;
  }

  async getJobsByCompanyId(companyId) {
    const result = await pool.query({
      text: `${SELECT_JOB_LIST} WHERE j.company_id = $1 ORDER BY j.created_at DESC`,
      values: [companyId],
    });
    return result.rows;
  }

  async getJobsByCategoryId(categoryId) {
    const result = await pool.query({
      text: `${SELECT_JOB_LIST} WHERE j.category_id = $1 ORDER BY j.created_at DESC`,
      values: [categoryId],
    });
    return result.rows;
  }

  async getJobById(id) {
    const result = await pool.query({
      text: `${SELECT_JOBS} WHERE j.id = $1`,
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Lowongan pekerjaan tidak ditemukan');
    }
    return result.rows[0];
  }

  async editJobById(id, payload) {
    await this.getJobById(id);
    await this._verifyRelations(payload);

    const sets = JOB_COLUMNS.map((col, i) => `${col} = $${i + 1}`).join(', ');
    const values = JOB_COLUMNS.map((col) => payload[col] ?? null);
    await pool.query({
      text: `UPDATE jobs SET ${sets}, updated_at = current_timestamp WHERE id = $${JOB_COLUMNS.length + 1}`,
      values: [...values, id],
    });
  }

  async deleteJobById(id) {
    const result = await pool.query({
      text: 'DELETE FROM jobs WHERE id = $1 RETURNING id',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus lowongan. Id tidak ditemukan');
    }
  }
}
