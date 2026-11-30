import { Router } from 'express';
import auth from '../middlewares/auth.js';

export default (controller) => {
  const router = Router();
  router.use(auth); // khusus user yang sedang login
  router.get('/', controller.getProfile);
  router.get('/applications', controller.getProfileApplications);
  router.get('/bookmarks', controller.getProfileBookmarks);
  return router;
};
