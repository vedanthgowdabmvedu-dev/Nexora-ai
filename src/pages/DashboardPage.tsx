import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Code2,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  Lightbulb,
  MessageSquare,
  PenTool,
  Send,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { NeuralOrb3D } from '../components/NeuralOrb3D';
import { getTodayUsageRecord, listConversations, listProjects } from '../services/dbService';
import { computeQuotaState } from '../utils/validators';
import type { Conversation } from '../types';

const QUICK_TOOLS = [
  { to: '/chat', title: 'AI Chat', sub: 'Multi-turn streaming', icon: MessageSquare },
  { to: '/tools/code', title: 'Code Assistant', sub: 'Generate and debug', icon: Code2 },
  { to: '/tools/writer', title: 'AI Writer', sub: 'Draft and polish', icon: PenTool },
  { to: '/tools/study', title: 'Study Assistant', sub: 'Notes and solutions', icon: GraduationCap },
  { to: '/tools/documents', title: 'Document Chat', sub: 'Analyze PDFs', icon: FileText },
  { to: '/tools/vision', title: 'Image Analysis', sub: 'Diagrams and OCR', icon: ImageIcon },
  { to: '/tools/brainstorm', title: 'Brainstorming', sub: 'Ideas and roadmaps', icon: Lightbulb },
];

export function DashboardPage() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [recentChats, setRecentChats] = useState<Conversation[]>([]);
  const [projectCount, setProjectCount] = useState(0);
  const [usedToday, setUsedToday] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      listConversations(user.uid, 5).catch(() => []),
      listProjects(user.uid).catch(() => []),
      getTodayUsageRecord(user.uid).catch(() => null),
    ]).then(([chats, projects, usage]) => {
      if (!active) return;
      setRecentChats(chats);
      setProjectCount(projects.length);
      setUsedToday(usage?.count ?? 0);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleQuickSend = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned) return;
    navigate(`/chat?prompt=${encodeURIComponent(cleaned)}`);
  };

  const firstName = (user?.displayName || user?.email?.split('@')[0] || 'Creator').split(' ')[0];
  const quota = computeQuotaState(profile?.plan ?? 'free', usedToday);

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="surface-card rounded-2xl p-6 md:p-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
        <div className="md:col-span-7 space-y-4">
          <p className="text-xs font-medium text-cyan">Google Gemini · {profile?.plan ?? 'free'} plan</p>
          <h1 className="font-headline text-3xl md:text-4xl text-balance">Hello, {firstName}</h1>
          <p className="text-sm md:text-base text-on-surface-variant max-w-lg leading-relaxed">
            Start a new conversation, analyze a PDF or diagram, or pick a specialized assistant below.
          </p>

          <form onSubmit={handleQuickSend} className="pt-2">
            <label htmlFor="dashboard-quick-prompt" className="sr-only">
              Ask NEXORA AI
            </label>
            <div className="flex items-center gap-2 pl-4 pr-2 py-1.5 rounded-xl bg-surface-low border border-outline-variant focus-within:border-cyan">
              <input
                id="dashboard-quick-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask anything to start a Gemini chat..."
                className="flex-1 bg-transparent border-none text-sm text-on-surface placeholder-on-surface-variant focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Start AI chat"
                className="p-2.5 rounded-lg neon-gradient text-white shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        <div className="md:col-span-5 flex justify-center">
          <NeuralOrb3D size="md" active />
        </div>
      </section>

      {/* Summary Stats Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface-card rounded-xl p-5 space-y-1">
          <p className="text-xs text-on-surface-variant">Requests today</p>
          <p className="font-headline text-2xl tabular-nums text-on-surface">
            {usedToday} <span className="text-sm font-body text-on-surface-variant">/ {quota.limit}</span>
          </p>
        </div>
        <div className="surface-card rounded-xl p-5 space-y-1">
          <p className="text-xs text-on-surface-variant">Recent conversations</p>
          <p className="font-headline text-2xl tabular-nums text-on-surface">{recentChats.length}</p>
        </div>
        <div className="surface-card rounded-xl p-5 space-y-1">
          <p className="text-xs text-on-surface-variant">Active projects</p>
          <p className="font-headline text-2xl tabular-nums text-on-surface">{projectCount}</p>
        </div>
      </section>

      {/* Quick Tools Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-xl">AI tools</h2>
          <Link to="/tools" className="text-xs font-medium text-cyan hover:underline">
            View all
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_TOOLS.map(({ to, title, sub, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="surface-card rounded-xl p-5 flex items-start gap-3.5 hover:border-primary/70 transition-colors"
            >
              <Icon className="w-5 h-5 text-cyan shrink-0 mt-0.5" />
              <div className="space-y-0.5 min-w-0">
                <p className="font-semibold text-sm text-on-surface">{title}</p>
                <p className="text-xs text-on-surface-variant">{sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Conversations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-xl">Recent conversations</h2>
          <Link to="/history" className="text-xs font-medium text-cyan hover:underline">
            Open history
          </Link>
        </div>

        <div className="surface-card rounded-2xl divide-y divide-outline-variant">
          {loading ? (
            <div className="p-6 text-sm text-on-surface-variant">Loading recent activity...</div>
          ) : recentChats.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-on-surface-variant">You have not started any conversations yet.</p>
              <Link
                to="/chat"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg neon-gradient text-xs font-semibold text-white"
              >
                <span>Start first chat</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            recentChats.map((chat) => (
              <Link
                key={chat.id}
                to={`/chat/${chat.id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-surface-container transition-colors gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <MessageSquare className="w-4 h-4 text-cyan shrink-0" />
                  <span className="text-sm font-medium truncate text-on-surface">{chat.title}</span>
                </div>
                <span className="text-xs text-on-surface-variant whitespace-nowrap">
                  {chat.tool} · {chat.modelId}
                </span>
              </Link>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
