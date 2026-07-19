import { verifyToken } from '../tokens.js';

// Requires a valid access token in `Authorization: Bearer <token>`.
// On success, attaches req.userId; on failure, responds and stops the chain.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ code: 'unauthorized', message: 'Missing or invalid Authorization header.' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    return res.status(401).json({ code: 'unauthorized', message: 'Invalid or expired token.' });
  }
  if (payload.type !== 'access') {
    return res.status(401).json({ code: 'unauthorized', message: 'Access token required.' });
  }

  req.userId = payload.sub;
  next();
}
