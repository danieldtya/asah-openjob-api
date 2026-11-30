import { Router } from 'express';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  postApplicationPayloadSchema,
  putApplicationPayloadSchema,
} from '../validator/applications.js';

export default (controller) => {
  const router = Router();
  router.use(auth); // semua endpoint applications wajib login

  router.post('/', validate(postApplicationPayloadSchema), controller.postApplication);
  router.get('/', controller.getApplications);
  router.get('/user/:userId', controller.getApplicationsByUserId);
  router.get('/job/:jobId', controller.getApplicationsByJobId);
  router.get('/:id', controller.getApplicationById);
  router.put('/:id', validate(putApplicationPayloadSchema), controller.putApplicationById);
  router.delete('/:id', controller.deleteApplicationById);
  return router;
};
