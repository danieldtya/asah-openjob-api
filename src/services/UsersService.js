import bcrypt from 'bcrypt';
import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { AuthenticationError, InvariantError, NotFoundError } from '../exceptions/index.js';

export default class UsersService {
  async addUser({ name, email, password, role }) {
    await this.verifyNewEmail(email);

    const id = `user-${nanoid(16)}`;
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await pool.query({
      text: 'INSERT INTO users (id, name, email, password, role) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      values: [id, name, email, hashedPassword, role],
    });
    return result.rows[0].id;
  }

  async verifyNewEmail(email) {
    const result = await pool.query({
      text: 'SELECT id FROM users WHERE email = $1',
      values: [email],
    });
    if (result.rowCount > 0) {
      throw new InvariantError('Gagal menambahkan user. Email sudah digunakan.');
    }
  }

  async getUserById(id) {
    const result = await pool.query({
      text: 'SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = $1',
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('User tidak ditemukan');
    }
    return result.rows[0];
  }

  async verifyUserCredential(email, password) {
    const result = await pool.query({
      text: 'SELECT id, password FROM users WHERE email = $1',
      values: [email],
    });
    if (!result.rowCount) {
      throw new AuthenticationError('Kredensial yang Anda berikan salah');
    }

    const { id, password: hashedPassword } = result.rows[0];
    const match = await bcrypt.compare(password, hashedPassword);
    if (!match) {
      throw new AuthenticationError('Kredensial yang Anda berikan salah');
    }
    return id;
  }
}
