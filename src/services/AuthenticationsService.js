import pool from '../db/pool.js';
import { InvariantError } from '../exceptions/index.js';

export default class AuthenticationsService {
  async addRefreshToken(token) {
    await pool.query({
      text: 'INSERT INTO authentications (token) VALUES ($1)',
      values: [token],
    });
  }

  async verifyRefreshToken(token) {
    const result = await pool.query({
      text: 'SELECT token FROM authentications WHERE token = $1',
      values: [token],
    });
    if (!result.rowCount) {
      throw new InvariantError('Refresh token tidak valid');
    }
  }

  async deleteRefreshToken(token) {
    await pool.query({
      text: 'DELETE FROM authentications WHERE token = $1',
      values: [token],
    });
  }
}
