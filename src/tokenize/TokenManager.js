import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import { InvariantError } from '../exceptions/index.js';

const TokenManager = {
  generateAccessToken: (payload) => jwt.sign(payload, process.env.ACCESS_TOKEN_KEY, {
    expiresIn: Number(process.env.ACCESS_TOKEN_AGE) || 3 * 60 * 60, // 3 jam
  }),

  // jwtid (klaim "jti") membuat setiap refresh token unik. Tanpa ini, dua login
  // di detik yang sama menghasilkan token identik dan bentrok dengan primary key
  // tabel authentications.
  generateRefreshToken: (payload) => jwt.sign(payload, process.env.REFRESH_TOKEN_KEY, {
    jwtid: nanoid(16),
  }),

  verifyAccessToken: (token) => jwt.verify(token, process.env.ACCESS_TOKEN_KEY),

  verifyRefreshToken: (refreshToken) => {
    try {
      return jwt.verify(refreshToken, process.env.REFRESH_TOKEN_KEY);
    } catch {
      throw new InvariantError('Refresh token tidak valid');
    }
  },
};

export default TokenManager;
