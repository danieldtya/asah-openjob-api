import fs from 'node:fs';
import { InvariantError, NotFoundError } from '../exceptions/index.js';
import { success } from '../utils/response.js';

export default class DocumentsController {
  constructor(documentsService) {
    this._service = documentsService;
  }

  postDocument = async (req, res) => {
    if (!req.file) {
      throw new InvariantError('File is required. Unggah berkas PDF dengan field "document" (maks. 5 MB)');
    }

    const document = await this._service.addDocument(req.user.id, req.file);
    return success(res, {
      statusCode: 201,
      message: 'Dokumen berhasil diunggah',
      data: {
        documentId: document.id,
        filename: document.filename,
        originalName: document.original_name,
        size: document.size,
      },
    });
  };

  getDocuments = async (req, res) => {
    const documents = await this._service.getDocuments();
    return success(res, { data: { documents } });
  };

  // Menampilkan berkas PDF langsung di browser (inline), bukan JSON.
  getDocumentById = async (req, res) => {
    const document = await this._service.getDocumentById(req.params.id);
    const filePath = this._service.getFilePath(document.filename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundError('Berkas dokumen tidak ditemukan di server');
    }

    const safeName = document.original_name.replace(/["\\\r\n]/g, '');
    res.set('Content-Type', 'application/pdf');
    res.set(
      'Content-Disposition',
      `inline; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(document.original_name)}`,
    );
    return res.sendFile(filePath);
  };

  deleteDocumentById = async (req, res) => {
    await this._service.deleteDocumentById(req.params.id, req.user.id);
    return success(res, { message: 'Dokumen berhasil dihapus' });
  };
}
