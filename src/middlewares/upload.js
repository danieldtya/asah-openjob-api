import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { nanoid } from 'nanoid';
import { InvariantError } from '../exceptions/index.js';

export const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024; // 5 MB
export const DOCUMENTS_DIR = path.resolve(process.cwd(), 'uploads', 'documents');

fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: DOCUMENTS_DIR,
  // nama berkas dibuat server agar unik dan aman (tidak memakai nama dari client)
  filename: (req, file, cb) => cb(null, `${Date.now()}-${nanoid(10)}.pdf`),
});

// Lapis pertama validasi MIME type: tolak sebelum berkas ditulis ke disk.
const fileFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';

  if (!isPdfMime || !isPdfExt) {
    return cb(new InvariantError('File is required to be a PDF document'));
  }
  return cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_DOCUMENT_SIZE, files: 1 },
});

// field form-data bernama "document"
export const uploadDocument = upload.single('document');
