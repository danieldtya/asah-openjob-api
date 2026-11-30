import { Router } from 'express';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import {
  postAuthenticationPayloadSchema,
  refreshTokenPayloadSchema,
} from '../validator/authentications.js';

export default (controller) => {
  const router = Router();
  router.post('/', validate(postAuthenticationPayloadSchema), controller.postAuthentication);
  router.put('/', validate(refreshTokenPayloadSchema), controller.putAuthentication);
  router.delete('/', auth, validate(refreshTokenPayloadSchema), controller.deleteAuthentication);
  return router;
};
