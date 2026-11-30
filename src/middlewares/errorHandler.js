import { ClientError } from '../exceptions/index.js';
import { failed } from '../utils/response.js';

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ClientError) {
    return failed(res, err.statusCode, err.message);
  }

  // body JSON tidak bisa di-parse oleh express.json()
  if (err.type === 'entity.parse.failed') {
    return failed(res, 400, 'Body request harus berupa JSON yang valid');
  }

  // pelanggaran constraint dari PostgreSQL
  if (err.code === '23505') {
    return failed(res, 400, 'Data sudah ada (melanggar unique constraint)');
  }
  if (err.code === '23503') {
    return failed(res, 404, 'Data relasi yang dirujuk tidak ditemukan');
  }

  console.error(err);
  return res.status(500).json({
    status: 'error',
    message: 'Maaf, terjadi kegagalan pada server kami.',
  });
};

export const notFoundHandler = (req, res) => failed(res, 404, 'Resource tidak ditemukan');

export default errorHandler;
