import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { NotFoundError } from '../exceptions/index.js';

export default class CompaniesService {
  async addCompany({ name, location, description = null }, ownerId) {
    const id = `company-${nanoid(16)}`;
    const result = await pool.query({
      text: 'INSERT INTO companies (id, owner_id, name, location, description) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      values: [id, ownerId, name, location, description],
    });
    return result.rows[0].id;
  }

  async getCompanies() {
    const result = await pool.query(
      // daftar: 6 field ringkas; detail (getCompanyById) tetap lengkap
      'SELECT id, owner_id, name, location, description, created_at FROM companies ORDER BY created_at',
    );
    return result.rows;
  }

  async getCompanyById(id) {
    const result = await pool.query({
      text: 'SELECT id, owner_id, name, location, description, created_at, updated_at FROM companies WHERE id = $1',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Perusahaan tidak ditemukan');
    }
    return result.rows[0];
  }

  async editCompanyById(id, { name, location, description = null }) {
    const result = await pool.query({
      text: `UPDATE companies SET name = $1, location = $2, description = $3, updated_at = current_timestamp
             WHERE id = $4 RETURNING id`,
      values: [name, location, description, id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal memperbarui perusahaan. Id tidak ditemukan');
    }
  }

  async deleteCompanyById(id) {
    const result = await pool.query({
      text: 'DELETE FROM companies WHERE id = $1 RETURNING id',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus perusahaan. Id tidak ditemukan');
    }
  }
}
