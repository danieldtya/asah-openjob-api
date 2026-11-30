import TokenManager from '../tokenize/TokenManager.js';
import { success } from '../utils/response.js';

export default class AuthenticationsController {
  constructor(authenticationsService, usersService) {
    this._authenticationsService = authenticationsService;
    this._usersService = usersService;
  }

  postAuthentication = async (req, res) => {
    const { email, password } = req.body;
    const id = await this._usersService.verifyUserCredential(email, password);

    const accessToken = TokenManager.generateAccessToken({ id });
    const refreshToken = TokenManager.generateRefreshToken({ id });
    await this._authenticationsService.addRefreshToken(refreshToken);

    return success(res, {
      message: 'Authentication berhasil ditambahkan',
      data: { accessToken, refreshToken },
    });
  };

  putAuthentication = async (req, res) => {
    const { refreshToken } = req.body;
    await this._authenticationsService.verifyRefreshToken(refreshToken);
    const { id } = TokenManager.verifyRefreshToken(refreshToken);

    const accessToken = TokenManager.generateAccessToken({ id });
    return success(res, { message: 'Access Token berhasil diperbarui', data: { accessToken } });
  };

  deleteAuthentication = async (req, res) => {
    const { refreshToken } = req.body;
    await this._authenticationsService.verifyRefreshToken(refreshToken);
    await this._authenticationsService.deleteRefreshToken(refreshToken);
    return success(res, { message: 'Refresh token berhasil dihapus' });
  };
}
