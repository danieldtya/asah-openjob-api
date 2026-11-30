import { success } from '../utils/response.js';

export default class UsersController {
  constructor(usersService) {
    this._service = usersService;
  }

  postUser = async (req, res) => {
    const id = await this._service.addUser(req.body);
    return success(res, { statusCode: 201, message: 'User berhasil ditambahkan', data: { id } });
  };

  getUserById = async (req, res) => {
    const user = await this._service.getUserById(req.params.id);
    return success(res, { data: user });
  };
}
