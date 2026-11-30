import { success } from '../utils/response.js';

export default class ProfileController {
  constructor(usersService, applicationsService, bookmarksService) {
    this._usersService = usersService;
    this._applicationsService = applicationsService;
    this._bookmarksService = bookmarksService;
  }

  getProfile = async (req, res) => {
    const user = await this._usersService.getUserById(req.user.id);
    return success(res, { data: user });
  };

  getProfileApplications = async (req, res) => {
    const applications = await this._applicationsService.getApplicationsByUserId(req.user.id);
    return success(res, { data: { applications } });
  };

  getProfileBookmarks = async (req, res) => {
    const bookmarks = await this._bookmarksService.getBookmarksByUserId(req.user.id);
    return success(res, { data: { bookmarks } });
  };
}
