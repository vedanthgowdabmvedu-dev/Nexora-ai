import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FolderKanban, FolderPlus, MessageSquare, Search, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  createProject,
  deleteConversation,
  deleteProject,
  listConversations,
  listProjects,
} from '../services/dbService';
import { ConfirmDialog } from '../components/ConfirmDialog';
import type { Conversation, ProjectWorkspace } from '../types';

export function HistoryPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [items, setItems] = useState<Conversation[]>([]);
  const [filter, setFilter] = useState(params.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setItems(await listConversations(user.uid, 100));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = items.filter((item) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return item.title.toLowerCase().includes(q) || item.tool.toLowerCase().includes(q) || item.modelId.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline text-3xl">Conversation History</h1>
          <p className="text-sm text-on-surface-variant">Search, revisit, or remove saved conversations.</p>
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="history-search" className="sr-only">
            Search conversations
          </label>
          <Search className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="history-search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Search by title or tool..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-surface border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
        </div>
      </div>

      <div className="surface-card rounded-2xl divide-y divide-outline-variant">
        {loading ? (
          <div className="p-6 text-sm text-on-surface-variant">Loading conversations...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-on-surface-variant">
              {filter ? 'No conversations match your search.' : 'No saved conversations yet.'}
            </p>
            <Link to="/chat" className="inline-block px-4 py-2 rounded-lg neon-gradient text-xs font-semibold text-white">
              Start a chat
            </Link>
          </div>
        ) : (
          filtered.map((conv) => (
            <div key={conv.id} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-surface-container transition-colors">
              <Link to={`/chat/${conv.id}`} className="flex items-center gap-3.5 min-w-0 flex-1">
                <MessageSquare className="w-4 h-4 text-cyan shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-sm text-on-surface truncate">{conv.title}</p>
                  <p className="text-xs text-on-surface-variant">
                    {conv.tool} · {conv.modelId}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setPendingDelete(conv)}
                aria-label={`Delete ${conv.title}`}
                className="p-2 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete conversation"
        description={`Delete "${pendingDelete?.title ?? ''}" permanently?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (user && pendingDelete) {
            await deleteConversation(user.uid, pendingDelete.id);
            setPendingDelete(null);
            await load();
          }
        }}
      />
    </div>
  );
}

export function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectWorkspace[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState<ProjectWorkspace | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      setProjects(await listProjects(user.uid));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setError('');
    await createProject(user.uid, name.trim(), description.trim(), 'gemini-4-hydrogen', systemPrompt.trim());
    setName('');
    setDescription('');
    setSystemPrompt('');
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-headline text-3xl">Project Workspaces</h1>
        <p className="text-sm text-on-surface-variant">Organize recurring work with shared instructions and direct chat launch.</p>
      </div>

      <form onSubmit={handleCreate} className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="font-semibold text-base">Create a project</h2>
        {error && <p className="text-sm text-error">{error}</p>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label htmlFor="project-name" className="text-xs text-on-surface-variant">
              Project name
            </label>
            <input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Distributed Cache Design"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="project-desc" className="text-xs text-on-surface-variant">
              Description
            </label>
            <input
              id="project-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short goal or summary"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
            />
          </div>
        </div>
        <div className="space-y-1">
          <label htmlFor="project-prompt" className="text-xs text-on-surface-variant">
            Custom instructions (optional)
          </label>
          <textarea
            id="project-prompt"
            rows={2}
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="Guidelines passed to Gemini whenever you launch a chat inside this project..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-low border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl neon-gradient text-white text-sm font-semibold"
        >
          <FolderPlus className="w-4 h-4" />
          <span>Create project</span>
        </button>
      </form>

      {loading ? (
        <p className="text-sm text-on-surface-variant">Loading projects...</p>
      ) : projects.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center text-sm text-on-surface-variant">
          No project workspaces yet. Create one above to keep related chats organized.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((project) => {
            const launchParams = new URLSearchParams({ projectId: project.id });
            if (project.systemPrompt) launchParams.set('context', project.systemPrompt);
            return (
              <div key={project.id} className="surface-card rounded-2xl p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-on-surface-variant">
                    <FolderKanban className="w-5 h-5 text-cyan" />
                    <span>{project.modelId}</span>
                  </div>
                  <h3 className="font-semibold text-lg text-on-surface">{project.name}</h3>
                  <p className="text-sm text-on-surface-variant leading-relaxed">
                    {project.description || 'Active workspace'}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-outline-variant">
                  <Link to={`/chat?${launchParams.toString()}`} className="text-xs font-medium text-cyan hover:underline">
                    Open in chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPendingDelete(project)}
                    className="text-xs text-on-surface-variant hover:text-error"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete project"
        description={`Remove "${pendingDelete?.name ?? ''}" from your workspaces?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={async () => {
          if (pendingDelete) {
            await deleteProject(pendingDelete.id);
            setPendingDelete(null);
            await load();
          }
        }}
      />
    </div>
  );
}
