import { success } from '../utils/response.js';

export default class CompaniesController {
  constructor(companiesService) {
    this._service = companiesService;
  }

  postCompany = async (req, res) => {
    const id = await this._service.addCompany(req.body, req.user.id);
    return success(res, { statusCode: 201, message: 'Perusahaan berhasil ditambahkan', data: { id } });
  };

  getCompanies = async (req, res) => {
    const companies = await this._service.getCompanies();
    return success(res, { data: { companies } });
  };

  getCompanyById = async (req, res) => {
    const company = await this._service.getCompanyById(req.params.id);
    return success(res, { data: company });
  };

  putCompanyById = async (req, res) => {
    await this._service.editCompanyById(req.params.id, req.body);
    return success(res, { message: 'Perusahaan berhasil diperbarui' });
  };

  deleteCompanyById = async (req, res) => {
    await this._service.deleteCompanyById(req.params.id);
    return success(res, { message: 'Perusahaan berhasil dihapus' });
  };
}
