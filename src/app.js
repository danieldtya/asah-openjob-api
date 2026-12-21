import express from 'express';

import UsersService from './services/UsersService.js';
import AuthenticationsService from './services/AuthenticationsService.js';
import CompaniesService from './services/CompaniesService.js';
import CategoriesService from './services/CategoriesService.js';
import JobsService from './services/JobsService.js';
import ApplicationsService from './services/ApplicationsService.js';
import BookmarksService from './services/BookmarksService.js';
import DocumentsService from './services/DocumentsService.js';

import UsersController from './controllers/UsersController.js';
import AuthenticationsController from './controllers/AuthenticationsController.js';
import CompaniesController from './controllers/CompaniesController.js';
import CategoriesController from './controllers/CategoriesController.js';
import JobsController from './controllers/JobsController.js';
import ApplicationsController from './controllers/ApplicationsController.js';
import BookmarksController from './controllers/BookmarksController.js';
import ProfileController from './controllers/ProfileController.js';
import DocumentsController from './controllers/DocumentsController.js';

import usersRoutes from './routes/users.js';
import authenticationsRoutes from './routes/authentications.js';
import companiesRoutes from './routes/companies.js';
import categoriesRoutes from './routes/categories.js';
import jobsRoutes from './routes/jobs.js';
import applicationsRoutes from './routes/applications.js';
import bookmarksRoutes from './routes/bookmarks.js';
import profileRoutes from './routes/profile.js';
import documentsRoutes from './routes/documents.js';

import errorHandler, { notFoundHandler } from './middlewares/errorHandler.js';

// cacheService (Redis) dan producerService (RabbitMQ) dibuat di server.js lalu
// disuntikkan ke sini, sehingga app.js tidak perlu tahu cara koneksinya.
const createApp = ({ cacheService, producerService }) => {
  // services
  const usersService = new UsersService();
  const authenticationsService = new AuthenticationsService();
  const companiesService = new CompaniesService();
  const categoriesService = new CategoriesService();
  const jobsService = new JobsService(companiesService, categoriesService);
  const applicationsService = new ApplicationsService(jobsService);
  const bookmarksService = new BookmarksService(jobsService);
  const documentsService = new DocumentsService();

  // controllers
  const usersController = new UsersController(usersService, cacheService);
  const authenticationsController = new AuthenticationsController(
    authenticationsService,
    usersService,
  );
  const companiesController = new CompaniesController(companiesService, cacheService);
  const categoriesController = new CategoriesController(categoriesService);
  const jobsController = new JobsController(jobsService);
  const applicationsController = new ApplicationsController(
    applicationsService,
    cacheService,
    producerService,
  );
  const bookmarksController = new BookmarksController(bookmarksService, cacheService);
  const documentsController = new DocumentsController(documentsService);
  const profileController = new ProfileController(
    usersService,
    applicationsService,
    bookmarksService,
  );

  const app = express();
  app.use(express.json());

  app.use('/users', usersRoutes(usersController));
  app.use('/authentications', authenticationsRoutes(authenticationsController));
  app.use('/companies', companiesRoutes(companiesController));
  app.use('/categories', categoriesRoutes(categoriesController));
  app.use('/jobs', jobsRoutes(jobsController, bookmarksController));
  app.use('/applications', applicationsRoutes(applicationsController));
  app.use('/bookmarks', bookmarksRoutes(bookmarksController));
  app.use('/profile', profileRoutes(profileController));
  app.use('/documents', documentsRoutes(documentsController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp;
