import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { NotFoundError } from '../exceptions/index.js';

export default class CategoriesService {
  async addCategory({ name }) {
    const id = `category-${nanoid(16)}`;
    const result = await pool.query({
      text: 'INSERT INTO categories (id, name) VALUES ($1, $2) RETURNING id',
      values: [id, name],
    });
    return result.rows[0].id;
  }

  async getCategories() {
    const result = await pool.query(
      'SELECT id, name, created_at, updated_at FROM categories ORDER BY created_at',
    );
    return result.rows;
  }

  async getCategoryById(id) {
    const result = await pool.query({
      text: 'SELECT id, name, created_at, updated_at FROM categories WHERE id = $1',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Kategori tidak ditemukan');
    }
    return result.rows[0];
  }

  async editCategoryById(id, { name }) {
    const result = await pool.query({
      text: 'UPDATE categories SET name = $1, updated_at = current_timestamp WHERE id = $2 RETURNING id',
      values: [name, id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal memperbarui kategori. Id tidak ditemukan');
    }
  }

  async deleteCategoryById(id) {
    const result = await pool.query({
      text: 'DELETE FROM categories WHERE id = $1 RETURNING id',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Gagal menghapus kategori. Id tidak ditemukan');
    }
  }
}
