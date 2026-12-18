import type { PlanTier } from '../types';

export const PLAN_DAILY_LIMITS: Record<PlanTier, number> = {
  free: 30,
  pro: 500,
  ultra: 5000,
};

export const ALLOWED_UPLOAD_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
]);

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
export const MAX_FILES_PER_REQUEST = 3;

export function buildConversationTitle(rawPrompt: string): string {
  const cleaned = rawPrompt.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  if (cleaned.length <= 56) return cleaned;
  return `${cleaned.slice(0, 53).trimEnd()}...`;
}

export function sanitizeStringLength(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateEmailAddress(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (trimmed.length > 254) return 'Email address is too long.';
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!pattern.test(trimmed)) return 'Please enter a valid email address.';
  return null;
}

export function validateSignupForm(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string | null {
  if (input.name.trim().length < 2) return 'Full name must be at least 2 characters.';
  if (input.name.trim().length > 120) return 'Full name must be 120 characters or fewer.';
  const emailErr = validateEmailAddress(input.email);
  if (emailErr) return emailErr;
  if (input.password.length < 8) return 'Password must be at least 8 characters.';
  if (input.password !== input.confirmPassword) return 'Passwords do not match.';
  return null;
}

export function validateUploadFiles(files: Array<{ name: string; type: string; size: number }>): string | null {
  if (files.length > MAX_FILES_PER_REQUEST) {
    return `You can attach up to ${MAX_FILES_PER_REQUEST} files at once.`;
  }
  for (const file of files) {
    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      return `"${file.name}" has an unsupported file format (${file.type || 'unknown'}).`;
    }
    if (file.size <= 0) {
      return `"${file.name}" is empty.`;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return `"${file.name}" exceeds the 15 MB size limit.`;
    }
  }
  return null;
}

export function computeQuotaState(plan: PlanTier, usedToday: number): {
  limit: number;
  remaining: number;
  percentUsed: number;
  exceeded: boolean;
} {
  const limit = PLAN_DAILY_LIMITS[plan] ?? PLAN_DAILY_LIMITS.free;
  const safeUsed = Math.max(0, Math.floor(usedToday));
  const remaining = Math.max(0, limit - safeUsed);
  const percentUsed = Math.min(100, Math.round((safeUsed / limit) * 100));
  return {
    limit,
    remaining,
    percentUsed,
    exceeded: safeUsed >= limit,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getTodayDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function mapAuthErrorMessage(rawMessage: string): string {
  if (rawMessage.includes('auth/operation-not-allowed')) {
    return 'Email/password sign-in is not yet enabled in Firebase Console. Sign in with Google, or enable Email/Password under Authentication > Sign-in method.';
  }
  if (rawMessage.includes('auth/invalid-credential') || rawMessage.includes('auth/wrong-password')) {
    return 'Invalid email or password. Please try again.';
  }
  if (rawMessage.includes('auth/user-not-found')) {
    return 'No account found with that email address.';
  }
  if (rawMessage.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists.';
  }
  if (rawMessage.includes('auth/weak-password')) {
    return 'Please choose a stronger password (at least 8 characters).';
  }
  if (rawMessage.includes('auth/popup-closed-by-user')) {
    return 'Sign-in window was closed before completing authentication.';
  }
  if (rawMessage.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (rawMessage.includes('auth/network-request-failed')) {
    return 'Network error while reaching Firebase Authentication.';
  }
  return rawMessage.replace(/^Firebase:\s*/i, '').trim() || 'Authentication request failed.';
}
