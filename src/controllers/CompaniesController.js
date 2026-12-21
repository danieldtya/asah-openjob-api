import { cacheKeys } from '../cache/CacheService.js';
import { success } from '../utils/response.js';

export default class CompaniesController {
  constructor(companiesService, cacheService) {
    this._service = companiesService;
    this._cache = cacheService;
  }

  postCompany = async (req, res) => {
    const id = await this._service.addCompany(req.body, req.user.id);
    await this._cache.delete(cacheKeys.company(id));
    return success(res, { statusCode: 201, message: 'Perusahaan berhasil ditambahkan', data: { id } });
  };

  getCompanies = async (req, res) => {
    const companies = await this._service.getCompanies();
    return success(res, { data: { companies } });
  };

  getCompanyById = async (req, res) => {
    const { id } = req.params;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.company(id),
      () => this._service.getCompanyById(id),
    );
    res.set('X-Data-Source', source);
    return success(res, { data });
  };

  putCompanyById = async (req, res) => {
    await this._service.editCompanyById(req.params.id, req.body);
    await this._cache.delete(cacheKeys.company(req.params.id));
    return success(res, { message: 'Perusahaan berhasil diperbarui' });
  };

  deleteCompanyById = async (req, res) => {
    await this._service.deleteCompanyById(req.params.id);
    await this._cache.delete(cacheKeys.company(req.params.id));
    return success(res, { message: 'Perusahaan berhasil dihapus' });
  };
}
