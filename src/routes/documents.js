import { Router } from 'express';
import auth from '../middlewares/auth.js';
import { uploadDocument } from '../middlewares/upload.js';

export default (controller) => {
  const router = Router();

  // public: daftar dokumen dan tampilan PDF
  router.get('/', controller.getDocuments);
  router.get('/:id', controller.getDocumentById);

  // protected: auth dijalankan lebih dulu agar request tanpa token
  // tidak sempat mengunggah berkas ke disk
  router.post('/', auth, uploadDocument, controller.postDocument);
  router.delete('/:id', auth, controller.deleteDocumentById);

  return router;
};
