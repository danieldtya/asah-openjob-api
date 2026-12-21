import { cacheKeys } from '../cache/CacheService.js';
import { success } from '../utils/response.js';

export default class UsersController {
  constructor(usersService, cacheService) {
    this._service = usersService;
    this._cache = cacheService;
  }

  postUser = async (req, res) => {
    const id = await this._service.addUser(req.body);
    return success(res, { statusCode: 201, message: 'User berhasil ditambahkan', data: { id } });
  };

  getUserById = async (req, res) => {
    const { id } = req.params;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.user(id),
      () => this._service.getUserById(id),
    );
    res.set('X-Data-Source', source);
    return success(res, { data });
  };
}
