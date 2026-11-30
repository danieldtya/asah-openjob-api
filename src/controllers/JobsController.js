import { success } from '../utils/response.js';

export default class JobsController {
  constructor(jobsService) {
    this._service = jobsService;
  }

  postJob = async (req, res) => {
    const id = await this._service.addJob(req.body);
    return success(res, { statusCode: 201, message: 'Lowongan berhasil ditambahkan', data: { id } });
  };

  getJobs = async (req, res) => {
    const { title, 'company-name': companyName } = req.query;
    const jobs = await this._service.getJobs({ title, companyName });
    return success(res, { data: { jobs } });
  };

  getJobsByCompanyId = async (req, res) => {
    const jobs = await this._service.getJobsByCompanyId(req.params.companyId);
    return success(res, { data: { jobs } });
  };

  getJobsByCategoryId = async (req, res) => {
    const jobs = await this._service.getJobsByCategoryId(req.params.categoryId);
    return success(res, { data: { jobs } });
  };

  getJobById = async (req, res) => {
    const job = await this._service.getJobById(req.params.id);
    return success(res, { data: job });
  };

  putJobById = async (req, res) => {
    await this._service.editJobById(req.params.id, req.body);
    return success(res, { message: 'Lowongan berhasil diperbarui' });
  };

  deleteJobById = async (req, res) => {
    await this._service.deleteJobById(req.params.id);
    return success(res, { message: 'Lowongan berhasil dihapus' });
  };
}
