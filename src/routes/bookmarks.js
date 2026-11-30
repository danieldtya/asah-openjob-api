import { Router } from 'express';
import auth from '../middlewares/auth.js';

export default (controller) => {
  const router = Router();
  router.get('/', auth, controller.getBookmarks);
  return router;
};
