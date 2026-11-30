import { Router } from 'express';
import validate from '../middlewares/validate.js';
import { userPayloadSchema } from '../validator/users.js';

export default (controller) => {
  const router = Router();
  router.post('/', validate(userPayloadSchema), controller.postUser);
  router.get('/:id', controller.getUserById);
  return router;
};
