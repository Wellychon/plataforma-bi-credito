import { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { createError } from './errorHandler';

export interface AuthenticatedRequest extends Request {
  user?: any;
  tenant?: any;
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  passport.authenticate('jwt', { session: false }, (err: any, user: any) => {
    if (err) {
      return next(err);
    }
    
    if (!user) {
      return next(createError('Authentication required', 401));
    }

    req.user = user;
    next();
  })(req, res, next);
}

export function authorize(roles: string[] = []) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createError('Authentication required', 401));
    }

    if (roles.length > 0 && !roles.includes(req.user.perfil)) {
      return next(createError('Insufficient permissions', 403));
    }

    next();
  };
}

export async function attachTenant(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next();
    }

    const db = require('../config/database').getDatabase();
    const empresa = await db('empresas')
      .where({ id: req.user.empresa_id })
      .first();

    if (!empresa || !empresa.ativo) {
      return next(createError('Tenant not found or inactive', 403));
    }

    req.tenant = empresa;
    next();
  } catch (error) {
    next(error);
  }
}