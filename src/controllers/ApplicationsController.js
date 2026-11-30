import { AuthorizationError } from '../exceptions/index.js';
import { success } from '../utils/response.js';

export default class ApplicationsController {
  constructor(applicationsService) {
    this._service = applicationsService;
  }

  postApplication = async (req, res) => {
    const { user_id: bodyUserId, job_id: jobId, status } = req.body;
    const userId = req.user.id;

    // user hanya boleh melamar atas namanya sendiri
    if (bodyUserId && bodyUserId !== userId) {
      throw new AuthorizationError('Anda tidak berhak melamar atas nama user lain');
    }

    const id = await this._service.addApplication({ userId, jobId, status });
    return success(res, { statusCode: 201, message: 'Lamaran berhasil dikirim', data: { id } });
  };

  getApplications = async (req, res) => {
    const applications = await this._service.getApplications();
    return success(res, { data: { applications } });
  };

  getApplicationById = async (req, res) => {
    const application = await this._service.getApplicationById(req.params.id);
    return success(res, { data: application });
  };

  getApplicationsByUserId = async (req, res) => {
    const applications = await this._service.getApplicationsByUserId(req.params.userId);
    return success(res, { data: { applications } });
  };

  getApplicationsByJobId = async (req, res) => {
    const applications = await this._service.getApplicationsByJobId(req.params.jobId);
    return success(res, { data: { applications } });
  };

  putApplicationById = async (req, res) => {
    await this._service.editApplicationStatusById(req.params.id, req.body.status);
    return success(res, { message: 'Status lamaran berhasil diperbarui' });
  };

  deleteApplicationById = async (req, res) => {
    await this._service.deleteApplicationById(req.params.id);
    return success(res, { message: 'Lamaran berhasil dihapus' });
  };
}
