import { success } from '../utils/response.js';

export default class BookmarksController {
  constructor(bookmarksService) {
    this._service = bookmarksService;
  }

  postBookmark = async (req, res) => {
    const id = await this._service.addBookmark(req.user.id, req.params.jobId);
    return success(res, { statusCode: 201, message: 'Bookmark berhasil ditambahkan', data: { id } });
  };

  getBookmarkById = async (req, res) => {
    const { jobId, id } = req.params;
    const bookmark = await this._service.getBookmarkById(id, jobId, req.user.id);
    return success(res, { data: bookmark });
  };

  getBookmarks = async (req, res) => {
    const bookmarks = await this._service.getBookmarksByUserId(req.user.id);
    return success(res, { data: { bookmarks } });
  };

  deleteBookmark = async (req, res) => {
    await this._service.deleteBookmark(req.user.id, req.params.jobId);
    return success(res, { message: 'Bookmark berhasil dihapus' });
  };
}
