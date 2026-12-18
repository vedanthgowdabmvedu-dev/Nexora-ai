import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

let cachedProjectId: string | null = null;

function readFirebaseProjectId(): string | null {
  if (cachedProjectId) return cachedProjectId;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      cachedProjectId = raw.projectId;
      return cachedProjectId;
    }
    return null;
  } catch {
    return null;
  }
}

function getVerifierAuth() {
  const projectId = readFirebaseProjectId();
  if (!projectId) {
    return null;
  }
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export function isAuthVerifierReady(): boolean {
  return Boolean(readFirebaseProjectId());
}

/**
 * Verifies Firebase ID tokens cryptographically using only projectId
 * (requires no IAM roles on Starter Tier / Google-hosted projects).
 */
export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const verifier = getVerifierAuth();
  if (!verifier) {
    res.status(503).json({
      error: 'FIREBASE_NOT_CONFIGURED',
      message: 'Firebase project configuration is missing. Complete Firebase setup first.',
    });
    return;
  }

  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Sign in required. Missing Firebase authentication token.',
    });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'UNAUTHORIZED', message: 'Empty authentication token.' });
    return;
  }

  try {
    const decoded = await verifier.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    next();
  } catch {
    res.status(401).json({
      error: 'INVALID_TOKEN',
      message: 'Your session has expired or is invalid. Please sign in again.',
    });
  }
}
