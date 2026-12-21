import { cacheKeys } from '../cache/CacheService.js';
import { success } from '../utils/response.js';

export default class BookmarksController {
  constructor(bookmarksService, cacheService) {
    this._service = bookmarksService;
    this._cache = cacheService;
  }

  postBookmark = async (req, res) => {
    const id = await this._service.addBookmark(req.user.id, req.params.jobId);
    await this._cache.delete(cacheKeys.bookmarksByUser(req.user.id));
    return success(res, { statusCode: 201, message: 'Bookmark berhasil ditambahkan', data: { id } });
  };

  getBookmarkById = async (req, res) => {
    const { jobId, id } = req.params;
    const bookmark = await this._service.getBookmarkById(id, jobId, req.user.id);
    return success(res, { data: bookmark });
  };

  getBookmarks = async (req, res) => {
    const userId = req.user.id;
    const { data, source } = await this._cache.getOrSet(
      cacheKeys.bookmarksByUser(userId),
      () => this._service.getBookmarksByUserId(userId),
    );
    res.set('X-Data-Source', source);
    return success(res, { data: { bookmarks: data } });
  };

  deleteBookmark = async (req, res) => {
    await this._service.deleteBookmark(req.user.id, req.params.jobId);
    await this._cache.delete(cacheKeys.bookmarksByUser(req.user.id));
    return success(res, { message: 'Bookmark berhasil dihapus' });
  };
}
