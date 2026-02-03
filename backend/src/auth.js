import jwt from 'jsonwebtoken';
import { httpError } from './utils/httpError.js';

export function signToken(payload) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }

  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

export function verifyToken(token) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set');
  }

  return jwt.verify(token, secret);
}

export function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length) : null;

  if (!token) {
    return next(httpError(401, 'Missing authorization token'));
  }

  try {
    const decoded = verifyToken(token);
    req.auth = decoded;
    return next();
  } catch (_e) {
    return next(httpError(401, 'Invalid or expired token'));
  }
}
