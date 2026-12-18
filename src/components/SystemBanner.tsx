import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { fetchHealthStatus } from '../services/aiService';

export function SystemBanner() {
  const [missing, setMissing] = useState<string[]>([]);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    fetchHealthStatus()
      .then((res) => {
        if (active && res?.config?.missingConfig?.length > 0) {
          setMissing(res.config.missingConfig);
        }
      })
      .catch(() => {
        if (active) setMissing(['SERVER_UNAVAILABLE']);
      });
    return () => {
      active = false;
    };
  }, []);

  if (dismissed || missing.length === 0) return null;

  return (
    <div
      role="alert"
      className="mx-4 lg:mx-8 mt-4 px-4 py-3 rounded-xl bg-error/12 border border-error/40 text-sm flex items-start justify-between gap-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-error shrink-0 mt-0.5" />
        <p className="text-on-surface leading-snug">
          <span className="font-semibold text-error">Configuration notice:</span>{' '}
          {missing.includes('GEMINI_API_KEY')
            ? 'GEMINI_API_KEY is not configured yet. Add it in Settings > Secrets to activate live Gemini AI responses.'
            : `Missing setup: ${missing.join(', ')}.`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss configuration notice"
        className="text-on-surface-variant hover:text-on-surface p-0.5"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
