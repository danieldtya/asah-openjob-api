import TokenManager from '../tokenize/TokenManager.js';
import { AuthenticationError } from '../exceptions/index.js';

// Memastikan request membawa header "Authorization: Bearer <access_token>" yang valid.
const auth = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AuthenticationError('Missing authentication');
  }

  try {
    const { id } = TokenManager.verifyAccessToken(token);
    req.user = { id };
    return next();
  } catch {
    throw new AuthenticationError('Access token tidak valid');
  }
};

export default auth;
