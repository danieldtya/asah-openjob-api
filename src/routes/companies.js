import { Router } from 'express';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { companyPayloadSchema } from '../validator/companies.js';

export default (controller) => {
  const router = Router();
  router.get('/', controller.getCompanies);
  router.get('/:id', controller.getCompanyById);
  router.post('/', auth, validate(companyPayloadSchema), controller.postCompany);
  router.put('/:id', auth, validate(companyPayloadSchema), controller.putCompanyById);
  router.delete('/:id', auth, controller.deleteCompanyById);
  return router;
};
