import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Code2, FileText, GraduationCap, PenTool } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { upsertUserProfile } from '../services/dbService';

const FOCUS_OPTIONS = [
  { id: 'engineering', title: 'Software engineering', description: 'Code synthesis, debugging, and architecture design.', icon: Code2 },
  { id: 'study', title: 'Study and learning', description: 'Step-by-step explanations, notes, and practice sets.', icon: GraduationCap },
  { id: 'research', title: 'Document research', description: 'PDF summarization and source-grounded Q&A.', icon: FileText },
  { id: 'writing', title: 'Writing and strategy', description: 'Clear emails, articles, rewrites, and planning.', icon: PenTool },
];

export function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const [selected, setSelected] = useState('engineering');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const handleFinish = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await upsertUserProfile({
        userId: user.uid,
        displayName: user.displayName || user.email?.split('@')[0] || 'NEXORA User',
        email: user.email || '',
        photoURL: user.photoURL || undefined,
        focusArea: selected,
        onboardingCompleted: true,
      });
      await refreshProfile();
    } finally {
      setSaving(false);
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-void flex items-center justify-center p-6">
      <div className="max-w-2xl w-full surface-card rounded-2xl p-8 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-cyan">Personalize your workspace</span>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-sm text-on-surface-variant hover:text-on-surface"
          >
            Skip
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="font-headline text-3xl text-on-surface">What will you use NEXORA AI for?</h1>
          <p className="text-sm text-on-surface-variant">You can switch between every AI tool anytime.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FOCUS_OPTIONS.map(({ id, title, description, icon: Icon }) => {
            const active = selected === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(id)}
                className={`text-left p-5 rounded-xl border transition-colors flex gap-3.5 ${
                  active
                    ? 'bg-primary-container/60 border-primary text-on-surface'
                    : 'bg-surface-low border-outline-variant hover:border-outline'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${active ? 'text-cyan' : 'text-on-surface-variant'}`} />
                <div className="space-y-1">
                  <p className="font-semibold text-sm">{title}</p>
                  <p className="text-xs text-on-surface-variant leading-relaxed">{description}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleFinish}
            className="px-6 py-2.5 rounded-xl neon-gradient text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Continue to dashboard'}
          </button>
        </div>
      </div>
    </div>
  );
}
