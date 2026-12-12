import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db } from './db.js';
import { User, Manager, ManagerPermissions } from '../src/types.js';

// In-memory token session mapping for secure, fast session tokens
const tokenSessions = new Map<string, { userId: string; role: 'admin' | 'manager' | 'customer'; expiresAt: number }>();

export function generateSessionToken(userId: string, role: 'admin' | 'manager' | 'customer'): string {
  const token = crypto.randomBytes(32).toString('hex');
  // 7 days expiration
  tokenSessions.set(token, {
    userId,
    role,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

export function revokeToken(token: string) {
  tokenSessions.delete(token);
}

export interface AuthenticatedRequest extends Request {
  user?: User | Manager;
  role?: 'admin' | 'manager' | 'customer';
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication token required.' });
  }

  const token = authHeader.substring(7);
  const session = tokenSessions.get(token);

  if (!session || session.expiresAt < Date.now()) {
    if (session) tokenSessions.delete(token);
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  const store = db.getData();

  if (session.role === 'manager') {
    const manager = store.managers.find(m => m.id === session.userId && m.isActive);
    if (!manager) {
      return res.status(401).json({ error: 'Manager account not found or deactivated.' });
    }
    req.user = manager;
    req.role = 'manager';
    return next();
  }

  const user = store.users.find(u => u.id === session.userId && u.isActive);
  if (!user) {
    return res.status(401).json({ error: 'User account not found or deactivated.' });
  }

  req.user = user;
  req.role = user.role;
  next();
}

export function optionalAuthenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.substring(7);
  const session = tokenSessions.get(token);

  if (session && session.expiresAt >= Date.now()) {
    const store = db.getData();
    if (session.role === 'manager') {
      const manager = store.managers.find(m => m.id === session.userId && m.isActive);
      if (manager) {
        req.user = manager;
        req.role = 'manager';
      }
    } else {
      const user = store.users.find(u => u.id === session.userId && u.isActive);
      if (user) {
        req.user = user;
        req.role = user.role;
      }
    }
  }
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || req.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Administrative privileges required.' });
  }
  next();
}

export function requireStaff(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user || (req.role !== 'admin' && req.role !== 'manager')) {
    return res.status(403).json({ error: 'Access denied. Staff privileges required.' });
  }
  next();
}

export function requireManagerPermission(permissionKey: keyof ManagerPermissions) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (req.role === 'admin') {
      return next(); // Admin has all permissions unconditionally
    }

    if (req.role === 'manager') {
      const manager = req.user as Manager;
      if (manager.permissions && manager.permissions[permissionKey]) {
        return next();
      }
      return res.status(403).json({
        error: `Permission denied. Your manager role lacks the '${permissionKey}' capability. Please contact an Administrator.`
      });
    }

    return res.status(403).json({ error: 'Access denied.' });
  };
}
