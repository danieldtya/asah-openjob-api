import { success } from '../utils/response.js';

export default class CategoriesController {
  constructor(categoriesService) {
    this._service = categoriesService;
  }

  postCategory = async (req, res) => {
    const id = await this._service.addCategory(req.body);
    return success(res, { statusCode: 201, message: 'Kategori berhasil ditambahkan', data: { id } });
  };

  getCategories = async (req, res) => {
    const categories = await this._service.getCategories();
    return success(res, { data: { categories } });
  };

  getCategoryById = async (req, res) => {
    const category = await this._service.getCategoryById(req.params.id);
    return success(res, { data: category });
  };

  putCategoryById = async (req, res) => {
    await this._service.editCategoryById(req.params.id, req.body);
    return success(res, { message: 'Kategori berhasil diperbarui' });
  };

  deleteCategoryById = async (req, res) => {
    await this._service.deleteCategoryById(req.params.id);
    return success(res, { message: 'Kategori berhasil dihapus' });
  };
}
