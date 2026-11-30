import { Router } from 'express';
import auth from '../middlewares/auth.js';
import validate from '../middlewares/validate.js';
import { jobPayloadSchema, jobQuerySchema } from '../validator/jobs.js';

export default (jobsController, bookmarksController) => {
  const router = Router();

  // public
  router.get('/', validate(jobQuerySchema, 'query'), jobsController.getJobs);
  router.get('/company/:companyId', jobsController.getJobsByCompanyId);
  router.get('/category/:categoryId', jobsController.getJobsByCategoryId);
  router.get('/:id', jobsController.getJobById);

  // protected
  router.post('/', auth, validate(jobPayloadSchema), jobsController.postJob);
  router.put('/:id', auth, validate(jobPayloadSchema), jobsController.putJobById);
  router.delete('/:id', auth, jobsController.deleteJobById);

  // bookmark (protected), pola /jobs/:jobId/bookmark
  router.post('/:jobId/bookmark', auth, bookmarksController.postBookmark);
  router.get('/:jobId/bookmark/:id', auth, bookmarksController.getBookmarkById);
  router.delete('/:jobId/bookmark', auth, bookmarksController.deleteBookmark);

  return router;
};
