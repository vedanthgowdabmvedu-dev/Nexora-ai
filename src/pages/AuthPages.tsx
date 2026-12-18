import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, User as UserIcon } from 'lucide-react';
import { NeuralOrb3D } from '../components/NeuralOrb3D';
import { useAuth } from '../contexts/AuthContext';
import {
  applyNewPassword,
  loginWithEmail,
  loginWithGoogle,
  requestPasswordReset,
  resendVerificationEmail,
  signupWithEmail,
  validateResetCode,
} from '../services/authService';
import { mapAuthErrorMessage, validateEmailAddress, validateSignupForm } from '../utils/validators';

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-void text-on-surface flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-4xl surface-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="hidden lg:flex lg:col-span-5 flex-col items-center justify-center p-8 bg-surface-low border-r border-outline-variant gap-6 text-center">
          <NeuralOrb3D size="md" active />
          <div className="space-y-2 max-w-xs">
            <p className="font-headline text-xl text-on-surface">NEXORA AI</p>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Sign in to access streaming Gemini intelligence and your private Firestore workspace.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center gap-6">
          <Link to="/" className="font-headline text-lg text-on-surface w-fit">
            NEXORA AI
          </Link>
          <div className="space-y-1">
            <h1 className="font-headline text-3xl text-on-surface">{title}</h1>
            <p className="text-sm text-on-surface-variant">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

function GoogleButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="w-full py-2.5 px-4 rounded-xl bg-white text-slate-900 border border-slate-200 text-sm font-semibold flex items-center justify-center gap-2.5 hover:bg-slate-50 transition-colors disabled:opacity-60"
    >
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
      <span>Continue with Google</span>
    </button>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      navigate('/dashboard');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmailAddress(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const cred = await loginWithEmail(email.trim(), password);
      navigate(cred.user.emailVerified ? '/dashboard' : '/verify-email');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue to your NEXORA AI workspace.">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
          {error}
        </div>
      )}

      <GoogleButton onClick={handleGoogle} disabled={busy} />

      <div className="flex items-center gap-3 text-xs text-on-surface-variant">
        <span className="h-px flex-1 bg-outline-variant" />
        <span>or with email</span>
        <span className="h-px flex-1 bg-outline-variant" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="text-xs font-medium text-on-surface-variant">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-medium text-on-surface-variant">
              Password
            </label>
            <Link to="/forgot-password" className="text-xs text-cyan hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Signing in...' : 'Sign in'}
        </button>
      </form>

      <p className="text-sm text-on-surface-variant text-center">
        New to NEXORA AI?{' '}
        <Link to="/signup" className="text-cyan font-medium hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await loginWithGoogle();
      navigate('/onboarding');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateSignupForm({ name, email, password, confirmPassword });
    if (validationError) {
      setError(validationError);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await signupWithEmail(name.trim(), email.trim(), password);
      navigate('/verify-email');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start building and learning with NEXORA AI.">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
          {error}
        </div>
      )}

      <GoogleButton onClick={handleGoogle} disabled={busy} />

      <div className="flex items-center gap-3 text-xs text-on-surface-variant">
        <span className="h-px flex-1 bg-outline-variant" />
        <span>or register with email</span>
        <span className="h-px flex-1 bg-outline-variant" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div className="space-y-1">
          <label htmlFor="signup-name" className="text-xs font-medium text-on-surface-variant">
            Full name
          </label>
          <div className="relative">
            <UserIcon className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="signup-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label htmlFor="signup-email" className="text-xs font-medium text-on-surface-variant">
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="signup-password" className="text-xs font-medium text-on-surface-variant">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="signup-confirm" className="text-xs font-medium text-on-surface-variant">
              Confirm password
            </label>
            <input
              id="signup-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-on-surface-variant text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-cyan font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailErr = validateEmailAddress(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }
    setError('');
    setBusy(true);
    try {
      await requestPasswordReset(email.trim());
      setMessage(`A password reset link has been sent to ${email.trim()}.`);
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email address to receive a password reset link.">
      {message && (
        <div role="status" className="p-3 rounded-xl bg-secondary-container border border-cyan/40 text-cyan text-sm">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <label htmlFor="forgot-email" className="text-xs font-medium text-on-surface-variant">
            Account email
          </label>
          <input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white disabled:opacity-60"
        >
          {busy ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
      <Link to="/login" className="text-sm text-cyan hover:underline w-fit">
        Back to sign in
      </Link>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const oobCode = params.get('oobCode') || '';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!oobCode) {
      setError('Missing password reset code. Open this link directly from your Firebase reset email.');
      return;
    }
    validateResetCode(oobCode)
      .then(setEmail)
      .catch((err) => setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err))));
  }, [oobCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      await applyNewPassword(oobCode, password);
      setDone(true);
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle={email ? `Updating password for ${email}` : 'Choose a strong password for your account.'}
    >
      {done && (
        <div role="status" className="p-3 rounded-xl bg-success/15 border border-success/40 text-success text-sm">
          Your password has been updated. You can now sign in.
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
          {error}
        </div>
      )}
      {email && !done && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 characters)"
            className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            className="w-full px-4 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white disabled:opacity-60"
          >
            {busy ? 'Updating...' : 'Update password'}
          </button>
        </form>
      )}
      <Link to="/login" className="text-sm text-cyan hover:underline w-fit">
        Go to sign in
      </Link>
    </AuthShell>
  );
}

export function EmailVerificationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const checkStatus = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await user.reload();
      if (user.emailVerified) {
        navigate('/onboarding');
      } else {
        setMessage('Your email is not verified yet. Please click the verification link in your inbox.');
      }
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      await resendVerificationEmail(user);
      setMessage('Verification email resent. Check your inbox and spam folder.');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle={`We sent a verification link to ${user?.email || 'your email address'}.`}
    >
      {message && (
        <div role="status" className="p-3 rounded-xl bg-secondary-container border border-cyan/40 text-cyan text-sm">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
          {error}
        </div>
      )}
      <div className="space-y-3">
        <button
          type="button"
          disabled={busy}
          onClick={checkStatus}
          className="w-full py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>I have verified my email</span>
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={resend}
          className="w-full py-2.5 rounded-xl border border-outline-variant text-sm font-medium hover:bg-surface-container"
        >
          Resend verification email
        </button>
      </div>
      <Link to="/login" className="text-sm text-cyan hover:underline w-fit">
        Back to sign in
      </Link>
    </AuthShell>
  );
}
