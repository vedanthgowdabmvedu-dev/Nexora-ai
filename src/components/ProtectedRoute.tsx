import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, firebaseReady } = useAuth();
  const location = useLocation();

  if (!firebaseReady) {
    return (
      <div className="min-h-screen bg-void flex items-center justify-center p-6">
        <div className="max-w-md w-full surface-card rounded-2xl p-8 space-y-3 border-error/40">
          <h1 className="font-headline text-2xl text-error">Firebase setup required</h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Connect Firebase Authentication and Firestore before accessing private workspaces.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-void flex items-center justify-center text-sm text-on-surface-variant">
        Loading your workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const usesPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  if (usesPasswordProvider && !user.emailVerified && location.pathname !== '/verify-email') {
    return <Navigate to="/verify-email" replace />;
  }

  return <>{children}</>;
}
