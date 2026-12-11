import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { forbidden, unauthorized } from '../errors';
import type { AuthService } from '../services/authService';
import type { AuthUser } from '../types';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

/** Requires a valid `Authorization: Bearer <jwt>` header and attaches `req.user`. */
export const authenticate =
  (auth: AuthService): RequestHandler =>
  (req: Request, _res: Response, next: NextFunction) => {
    const header = req.header('Authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw unauthorized('Missing bearer token');
    req.user = auth.verifyToken(token);
    next();
  };

/** Must run after {@link authenticate}. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== 'admin') throw forbidden('Admin access required', 'ADMIN_ONLY');
  next();
};
