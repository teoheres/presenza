import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  console.warn('WARNING: JWT_SECRET is not set. Set it in .env before production.');
}

// Short-lived token the app sends on every request.
export function signAccessToken(userId) {
  return jwt.sign({ sub: userId, type: 'access' }, SECRET || 'dev-secret', {
    expiresIn: '15m',
  });
}

// Long-lived token used to get a new access token without re-verifying by SMS.
export function signRefreshToken(userId) {
  return jwt.sign({ sub: userId, type: 'refresh' }, SECRET || 'dev-secret', {
    expiresIn: '30d',
  });
}

export function verifyToken(token) {
  return jwt.verify(token, SECRET || 'dev-secret');
}
