import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import {
  changeUserPassword,
  deleteUserAccount,
  logoutUser,
  updateUserDisplayProfile,
} from '../services/authService';
import {
  deleteAllUserData,
  listUploadedFiles,
  saveUserPreferences,
  upsertUserProfile,
} from '../services/dbService';
import { testGeminiConnectivity } from '../services/aiService';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatFileSize, mapAuthErrorMessage } from '../utils/validators';
import type { ThemeMode, ThinkingLevel, UploadedFileRecord } from '../types';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [uploads, setUploads] = useState<UploadedFileRecord[]>([]);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || profile?.displayName || '');
    setPhotoURL(user?.photoURL || profile?.photoURL || '');
  }, [user, profile]);

  useEffect(() => {
    if (!user) return;
    listUploadedFiles(user.uid).then(setUploads).catch(() => null);
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }
    setSaving(true);
    setError('');
    setStatus('');
    try {
      const safePhoto = photoURL.trim() && /^https?:\/\//i.test(photoURL.trim()) ? photoURL.trim() : undefined;
      await updateUserDisplayProfile(user, displayName.trim(), safePhoto);
      await upsertUserProfile({
        userId: user.uid,
        displayName: displayName.trim(),
        email: user.email || '',
        photoURL: safePhoto,
      });
      await refreshProfile();
      setStatus('Profile updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const providerLabel = user?.providerData[0]?.providerId === 'google.com' ? 'Google' : 'Email / Password';

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="font-headline text-3xl">Profile</h1>
        <p className="text-sm text-on-surface-variant">Manage your account details and review uploaded files.</p>
      </div>

      {status && <div className="p-3 rounded-xl bg-success/15 border border-success/40 text-success text-sm">{status}</div>}
      {error && <div className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">{error}</div>}

      <form onSubmit={handleSave} className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          {photoURL && /^https?:\/\//i.test(photoURL) ? (
            <img
              src={photoURL}
              alt={displayName || 'Profile avatar'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-outline-variant"
            />
          ) : (
            <div className="w-16 h-16 rounded-full neon-gradient text-white text-2xl font-headline flex items-center justify-center">
              {(displayName || user?.email || 'U')[0].toUpperCase()}
            </div>
          )}
          <div className="space-y-0.5">
            <p className="font-semibold text-base text-on-surface">{user?.email}</p>
            <p className="text-xs text-on-surface-variant">
              Sign-in: {providerLabel} · Plan: <span className="capitalize">{profile?.plan ?? 'free'}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="profile-name" className="text-xs text-on-surface-variant">
              Display name
            </label>
            <input
              id="profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="profile-photo" className="text-xs text-on-surface-variant">
              Avatar URL (https)
            </label>
            <input
              id="profile-photo"
              value={photoURL}
              onChange={(e) => setPhotoURL(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-xl neon-gradient text-white text-sm font-semibold disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>

      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-base">Uploaded files</h2>
        {uploads.length === 0 ? (
          <p className="text-sm text-on-surface-variant">No files uploaded yet.</p>
        ) : (
          <div className="divide-y divide-outline-variant">
            {uploads.map((file) => (
              <div key={file.id} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <a
                  href={file.downloadURL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate text-cyan hover:underline"
                >
                  {file.fileName}
                </a>
                <span className="text-xs text-on-surface-variant tabular-nums shrink-0">
                  {formatFileSize(file.size)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function SettingsPage() {
  const { user, preferences, refreshPreferences } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [saveHistory, setSaveHistory] = useState(true);
  const [defaultModel, setDefaultModel] = useState('gemini-4-hydrogen');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>('medium');
  const [newPassword, setNewPassword] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [diagState, setDiagState] = useState<{ ok?: boolean; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!preferences) return;
    setEmailNotifications(preferences.emailNotifications);
    setSaveHistory(preferences.saveHistory);
    setDefaultModel(preferences.defaultModel || 'gemini-4-hydrogen');
    setThinkingLevel(preferences.thinkingLevel || 'medium');
    setTheme(preferences.theme);
  }, [preferences, setTheme]);

  const handleSavePreferences = async () => {
    if (!user) return;
    setError('');
    setStatus('');
    try {
      await saveUserPreferences(user.uid, {
        theme,
        emailNotifications,
        saveHistory,
        defaultModel,
        thinkingLevel,
      });
      await refreshPreferences();
      setStatus('Preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save preferences.');
    }
  };

  const handleTestGemini = async () => {
    setTesting(true);
    setDiagState({ text: 'Testing live connection to Gemini API...' });
    try {
      const result = await testGeminiConnectivity();
      setDiagState({
        ok: true,
        text: `Connected to ${result.model} in ${result.latencyMs} ms — Response: "${result.reply}"`,
      });
    } catch (err) {
      setDiagState({
        ok: false,
        text: err instanceof Error ? err.message : 'Connectivity test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user) return;
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setError('');
    setStatus('');
    try {
      await changeUserPassword(user, newPassword);
      setNewPassword('');
      setStatus('Password updated.');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setConfirmDeleteOpen(false);
    try {
      await deleteAllUserData(user.uid);
      await deleteUserAccount(user);
      navigate('/');
    } catch (err) {
      setError(mapAuthErrorMessage(err instanceof Error ? err.message : String(err)));
    }
  };

  const usesPasswordProvider = Boolean(user?.providerData.some((p) => p.providerId === 'password'));

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="font-headline text-3xl">Settings</h1>
        <p className="text-sm text-on-surface-variant">Control theme, privacy, default model, and account security.</p>
      </div>

      {status && <div className="p-3 rounded-xl bg-success/15 border border-success/40 text-success text-sm">{status}</div>}
      {error && <div className="p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">{error}</div>}

      {/* Appearance & Model Defaults */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold text-base">Appearance & defaults</h2>

        <div className="space-y-2">
          <p className="text-xs text-on-surface-variant">Theme</p>
          <div className="grid grid-cols-3 gap-2">
            {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className={`py-2 rounded-lg border text-sm font-medium capitalize transition-colors ${
                  theme === mode
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface-low border-outline-variant text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="pref-model" className="text-xs text-on-surface-variant">
              Default Gemini model
            </label>
            <select
              id="pref-model"
              value={defaultModel}
              onChange={(e) => setDefaultModel(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface"
            >
              <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
              <option value="gemini-3.5-flash-lite">Gemini 3.5 Flash-Lite</option>
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="pref-thinking" className="text-xs text-on-surface-variant">
              Default reasoning depth
            </label>
            <select
              id="pref-thinking"
              value={thinkingLevel}
              onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface"
            >
              <option value="low">Fast</option>
              <option value="medium">Balanced</option>
              <option value="high">Deep</option>
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Product notifications</span>
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Save chat history to Firestore</span>
            <input
              type="checkbox"
              checked={saveHistory}
              onChange={(e) => setSaveHistory(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={() => void handleSavePreferences()}
          className="px-5 py-2.5 rounded-xl neon-gradient text-white text-sm font-semibold"
        >
          Save preferences
        </button>
      </section>

      {/* Gemini Connectivity Check */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-cyan" />
          <h2 className="font-semibold text-base">Gemini API connectivity</h2>
        </div>
        <p className="text-sm text-on-surface-variant">
          Runs an authenticated request against the server-side Gemini endpoint to verify live connectivity.
        </p>
        <button
          type="button"
          disabled={testing}
          onClick={() => void handleTestGemini()}
          className="px-4 py-2 rounded-lg border border-cyan/50 text-cyan text-sm font-medium hover:bg-secondary-container transition-colors disabled:opacity-50"
        >
          {testing ? 'Checking...' : 'Test Gemini connection'}
        </button>
        {diagState && (
          <div
            className={`p-3 rounded-xl text-xs font-code flex items-start gap-2 ${
              diagState.ok === true
                ? 'bg-success/12 border border-success/40 text-success'
                : diagState.ok === false
                  ? 'bg-error/12 border border-error/40 text-error'
                  : 'bg-surface-low border border-outline-variant text-on-surface-variant'
            }`}
          >
            {diagState.ok && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{diagState.text}</span>
          </div>
        )}
      </section>

      {/* Password & Danger Zone */}
      <section className="surface-card rounded-2xl p-6 space-y-5">
        <h2 className="font-semibold text-base">Account security</h2>

        {usesPasswordProvider ? (
          <div className="flex flex-col sm:flex-row gap-3">
            <label htmlFor="settings-new-pw" className="sr-only">
              New password
            </label>
            <input
              id="settings-new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 characters)"
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void handleChangePassword()}
              className="px-5 py-2.5 rounded-xl border border-outline-variant text-sm font-medium hover:bg-surface-container whitespace-nowrap"
            >
              Update password
            </button>
          </div>
        ) : (
          <p className="text-sm text-on-surface-variant">
            Your account uses Google Sign-In. Manage your password directly in your Google Account settings.
          </p>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-outline-variant">
          <button
            type="button"
            onClick={() => logoutUser().then(() => navigate('/login'))}
            className="text-sm text-on-surface-variant hover:text-on-surface"
          >
            Sign out
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="text-sm text-error hover:underline"
          >
            Delete account
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete account"
        description="This permanently removes your saved conversations, projects, preferences, and account."
        confirmLabel="Delete permanently"
        destructive
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={() => void handleDeleteAccount()}
      />
    </div>
  );
}
