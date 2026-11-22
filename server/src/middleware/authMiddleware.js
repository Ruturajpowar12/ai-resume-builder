import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function requireAuth(request, response, next) {
  const [scheme, token] = (request.get('authorization') || '').split(' ');

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ message: 'A valid bearer token is required.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return response.status(401).json({ message: 'The access token is invalid.' });
    }
    request.userId = payload.sub;
    return next();
  } catch {
    return response.status(401).json({ message: 'The access token is invalid or expired.' });
  }
}
