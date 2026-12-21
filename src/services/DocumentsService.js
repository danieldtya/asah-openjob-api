import fs from 'node:fs/promises';
import path from 'node:path';
import { nanoid } from 'nanoid';
import pool from '../db/pool.js';
import { AuthorizationError, InvariantError, NotFoundError } from '../exceptions/index.js';
import { DOCUMENTS_DIR } from '../middlewares/upload.js';

const removeFile = async (filePath) => {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
};

export default class DocumentsService {
  // Lapis kedua validasi: header MIME dari client bisa dipalsukan, jadi cek
  // "magic bytes". Setiap berkas PDF asli selalu diawali "%PDF-".
  async _verifyPdfSignature(filePath) {
    const handle = await fs.open(filePath, 'r');
    try {
      const buffer = Buffer.alloc(5);
      await handle.read(buffer, 0, 5, 0);
      return buffer.toString('ascii') === '%PDF-';
    } finally {
      await handle.close();
    }
  }

  async addDocument(userId, file) {
    const isPdf = await this._verifyPdfSignature(file.path);
    if (!isPdf) {
      await removeFile(file.path);
      throw new InvariantError('File is required to be a valid PDF document');
    }

    const id = `document-${nanoid(16)}`;
    const result = await pool.query({
      text: `INSERT INTO documents (id, user_id, filename, original_name, mime_type, size)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, filename, original_name, size`,
      values: [id, userId, file.filename, file.originalname, file.mimetype, file.size],
    });
    return result.rows[0];
  }

  async getDocuments() {
    const result = await pool.query(
      `SELECT id, user_id, filename, original_name, mime_type, size, created_at
       FROM documents ORDER BY created_at DESC`,
    );
    return result.rows;
  }

  async getDocumentById(id) {
    const result = await pool.query({
      text: `SELECT id, user_id, filename, original_name, mime_type, size, created_at
             FROM documents WHERE id = $1`,
      values: [id],
    });
    if (!result.rowCount) {
      throw new NotFoundError('Dokumen tidak ditemukan');
    }
    return result.rows[0];
  }

  getFilePath(filename) {
    return path.join(DOCUMENTS_DIR, filename);
  }

  async deleteDocumentById(id, userId) {
    const document = await this.getDocumentById(id);
    if (document.user_id !== userId) {
      throw new AuthorizationError('Anda tidak berhak menghapus dokumen ini');
    }

    await pool.query({ text: 'DELETE FROM documents WHERE id = $1', values: [id] });
    await removeFile(this.getFilePath(document.filename));
  }
}
