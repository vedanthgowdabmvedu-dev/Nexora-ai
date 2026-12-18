import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getTodayUsageRecord } from '../services/dbService';
import { computeQuotaState, PLAN_DAILY_LIMITS } from '../utils/validators';

const PLANS = [
  {
    id: 'free' as const,
    name: 'Free',
    audience: 'For personal exploration',
    price: '$0',
    cadence: 'forever',
    dailyLimit: PLAN_DAILY_LIMITS.free,
    features: [
      'Gemini 4 Hydrogen & Flash-Lite access',
      'Streaming chat and all 6 AI tools',
      'PDF and image uploads up to 15 MB',
      'Private Firestore history',
    ],
  },
  {
    id: 'pro' as const,
    name: 'Pro',
    audience: 'For daily engineering & writing',
    price: '$9.99',
    cadence: 'per month',
    dailyLimit: PLAN_DAILY_LIMITS.pro,
    highlight: true,
    features: [
      '500 requests per day',
      'Multi-project workspaces with custom context',
      'Priority request limits',
      'Expanded upload history',
    ],
  },
  {
    id: 'ultra' as const,
    name: 'Ultra',
    audience: 'For power users & intensive research',
    price: '$19.99',
    cadence: 'per month',
    dailyLimit: PLAN_DAILY_LIMITS.ultra,
    features: [
      '5,000 requests per day',
      'High-volume document & vision processing',
      'Ready for future connected providers',
      'Dedicated support priority',
    ],
  },
];

export function PricingPage() {
  const { user, profile } = useAuth();
  const [usedToday, setUsedToday] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!user) return;
    getTodayUsageRecord(user.uid)
      .then((rec) => setUsedToday(rec?.count ?? 0))
      .catch(() => null);
  }, [user]);

  const activePlan = profile?.plan ?? 'free';
  const quota = computeQuotaState(activePlan, usedToday);

  return (
    <div className={user ? 'text-on-surface' : 'min-h-screen bg-void text-on-surface'}>
      {!user && (
        <header className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between border-b border-outline-variant/60">
          <Link to="/" className="font-headline text-xl">
            NEXORA AI
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm text-on-surface-variant hover:text-on-surface">
              Sign in
            </Link>
            <Link to="/signup" className="px-4 py-2 rounded-lg neon-gradient text-sm font-medium text-white">
              Get started
            </Link>
          </div>
        </header>
      )}

      <div className={user ? 'max-w-5xl space-y-10' : 'max-w-5xl mx-auto px-6 py-12 space-y-10'}>
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <h1 className="font-headline text-4xl text-balance">Plans and usage</h1>
          <p className="text-sm md:text-base text-on-surface-variant leading-relaxed">
            Clear daily request quotas. No payment gateway is connected yet, so you will never be charged here.
          </p>
          {user && (
            <div className="pt-2 space-y-2 max-w-sm mx-auto">
              <p className="text-xs text-on-surface-variant tabular-nums">
                Active plan: <span className="capitalize text-on-surface font-medium">{activePlan}</span> · Used today: {usedToday} / {quota.limit}
              </p>
              <div className="h-2 rounded-full bg-surface-high overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${quota.percentUsed}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {notice && (
          <div role="status" className="p-4 rounded-xl bg-secondary-container border border-cyan/40 text-sm text-cyan text-center">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {PLANS.map((plan) => {
            const isCurrent = user && activePlan === plan.id;
            return (
              <div
                key={plan.id}
                className={`surface-card rounded-2xl p-6 flex flex-col justify-between gap-6 ${
                  plan.highlight ? 'border-primary' : ''
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h2 className="font-headline text-2xl">{plan.name}</h2>
                    <p className="text-xs text-on-surface-variant">{plan.audience}</p>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-headline text-4xl tabular-nums">{plan.price}</span>
                    <span className="text-xs text-on-surface-variant">{plan.cadence}</span>
                  </div>
                  <p className="text-xs font-medium text-cyan tabular-nums">
                    {plan.dailyLimit.toLocaleString()} requests / day
                  </p>
                  <ul className="space-y-2.5 text-sm text-on-surface-variant">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-cyan shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isCurrent ? (
                  <div className="py-2.5 rounded-xl bg-surface-high text-center text-sm font-medium text-on-surface">
                    Current plan
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setNotice(
                        `Checkout is disabled because no payment gateway is configured for ${plan.name}. No charges were made.`
                      )
                    }
                    className={`w-full py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      plan.highlight
                        ? 'neon-gradient text-white'
                        : 'border border-outline-variant text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    Select {plan.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
