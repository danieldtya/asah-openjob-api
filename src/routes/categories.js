import { Router } from 'express';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { categoryPayloadSchema } from '../validator/categories.js';

export default (controller) => {
  const router = Router();
  router.get('/', controller.getCategories);
  router.get('/:id', controller.getCategoryById);
  router.post('/', auth, validate(categoryPayloadSchema), controller.postCategory);
  router.put('/:id', auth, validate(categoryPayloadSchema), controller.putCategoryById);
  router.delete('/:id', auth, controller.deleteCategoryById);
  return router;
};
