import { AuthorizationError } from '../exceptions/index.js';
import { cacheKeys } from '../cache/CacheService.js';
import { APPLICATION_CREATED_QUEUE } from '../config/rabbitmq.js';
import { success } from '../utils/response.js';

export default class ApplicationsController {
  constructor(applicationsService, cacheService, producerService) {
    this._service = applicationsService;
    this._cache = cacheService;
    this._producer = producerService;
  }

  // daftar lamaran per user dan per job ikut berubah setiap ada lamaran baru/diubah/dihapus
  _invalidate({ id, user_id: userId, job_id: jobId }) {
    return this._cache.delete(
      cacheKeys.application(id),
      cacheKeys.applicationsByUser(userId),
      cacheKeys.applicationsByJob(jobId),
    );
  }

  postApplication = async (req, res) => {
    const { user_id: bodyUserId, job_id: jobId, status } = req.body;
    const userId = req.user.id;

    // user hanya boleh melamar atas namanya sendiri
    if (bodyUserId && bodyUserId !== userId) {
      throw new AuthorizationError('Anda tidak berhak melamar atas nama user lain');
    }

    const application = await this._service.addApplication({ userId, jobId, status });
    await this._invalidate(application);

    // Pesan dikirim tanpa ditunggu (fire-and-forget) supaya respons ke client
    // tidak ikut lambat. Pesan hanya dikirim setelah lamaran berhasil disimpan.
    this._producer
      .sendMessage(APPLICATION_CREATED_QUEUE, { application_id: application.id })
      .catch((error) => console.error('[RabbitMQ] gagal mengirim pesan:', error.message));

    return success(res, { statusCode: 201, message: 'Lamaran berhasil dikirim', data: application });
  };

  getApplications = async (req, res) => {
    const applications = await this._service.getApplications();
    return success(res, { data: { applications } });
  };

  getApplicationById = async (req, res) => {
    const { id } = req.params;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.application(id),
      () => this._service.getApplicationById(id),
    );
    res.set('X-Data-Source', source);
    return success(res, { data });
  };

  getApplicationsByUserId = async (req, res) => {
    const { userId } = req.params;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.applicationsByUser(userId),
      () => this._service.getApplicationsByUserId(userId),
    );
    res.set('X-Data-Source', source);
    return success(res, { data: { applications: data } });
  };

  getApplicationsByJobId = async (req, res) => {
    const { jobId } = req.params;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.applicationsByJob(jobId),
      () => this._service.getApplicationsByJobId(jobId),
    );
    res.set('X-Data-Source', source);
    return success(res, { data: { applications: data } });
  };

  putApplicationById = async (req, res) => {
    const application = await this._service.editApplicationStatusById(req.params.id, req.body.status);
    await this._invalidate(application);
    return success(res, { message: 'Status lamaran berhasil diperbarui' });
  };

  deleteApplicationById = async (req, res) => {
    const application = await this._service.deleteApplicationById(req.params.id);
    await this._invalidate(application);
    return success(res, { message: 'Lamaran berhasil dihapus' });
  };
}
