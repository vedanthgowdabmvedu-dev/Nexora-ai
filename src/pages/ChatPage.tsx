import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Check,
  Copy,
  Edit3,
  Mic,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchConfiguredModels, streamAIResponse } from '../services/aiService';
import {
  addMessage,
  createConversation,
  deleteConversation,
  getTodayUsageRecord,
  incrementDailyUsage,
  listConversations,
  listMessages,
  renameConversation,
} from '../services/dbService';
import { uploadUserFile } from '../services/storageService';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NeuralOrb3D } from '../components/NeuralOrb3D';
import { buildConversationTitle, computeQuotaState, formatFileSize, validateUploadFiles } from '../utils/validators';
import type { ChatMessage, Conversation, ProviderModel, ThinkingLevel } from '../types';

export function ChatPage() {
  const { conversationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, preferences } = useAuth();

  const [models, setModels] = useState<ProviderModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [thinkingLevel, setThinkingLevel] = useState<ThinkingLevel>('medium');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState(searchParams.get('prompt') || '');
  const [files, setFiles] = useState<File[]>([]);
  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const projectSystemPrompt = searchParams.get('context') || undefined;
  const projectId = searchParams.get('projectId') || null;

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchConfiguredModels()
      .then((res) => {
        if (!active) return;
        setModels(res.models);
        if (res.missingGeminiKey) {
          setError('GEMINI_API_KEY is not configured. Add it in Settings > Secrets to start chatting.');
        }
        const preferred = preferences?.defaultModel;
        const matched = res.models.find((m) => m.id === preferred);
        setSelectedModel(matched?.id ?? res.models[0]?.id ?? '');
        if (preferences?.thinkingLevel) {
          setThinkingLevel(preferences.thinkingLevel);
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load AI models.');
      });
    return () => {
      active = false;
    };
  }, [user, preferences?.defaultModel, preferences?.thinkingLevel]);

  const loadConversationsList = useCallback(async () => {
    if (!user) return;
    try {
      const list = await listConversations(user.uid, 50);
      setConversations(list);
    } catch {
      // Handled silently if user hasn't created any yet
    }
  }, [user]);

  useEffect(() => {
    void loadConversationsList();
  }, [loadConversationsList]);

  useEffect(() => {
    if (!user || !conversationId) {
      setMessages([]);
      return;
    }
    let active = true;
    setLoadingMsgs(true);
    listMessages(user.uid, conversationId)
      .then((items) => {
        if (active) setMessages(items);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load conversation messages.');
      })
      .finally(() => {
        if (active) setLoadingMsgs(false);
      });
    return () => {
      active = false;
    };
  }, [user, conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingText]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (selected.length === 0) return;
    const merged = [...files, ...selected];
    const validationErr = validateUploadFiles(merged);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setError('');
    setFiles(merged);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const sendPrompt = async (overrideText?: string) => {
    if (!user || isStreaming) return;
    const promptText = (overrideText ?? input).trim();
    if (!promptText) return;
    if (models.length === 0) {
      setError('No AI models are currently configured. Set GEMINI_API_KEY in Settings > Secrets.');
      return;
    }

    setError('');
    setIsStreaming(true);
    setStreamingText('');

    const saveHistory = preferences?.saveHistory ?? true;
    const activeModelId = selectedModel || models[0].id;
    let activeConvId = conversationId;
    const currentFiles = [...files];

    try {
      // Check daily quota before issuing request
      const usageRec = await getTodayUsageRecord(user.uid).catch(() => null);
      const quota = computeQuotaState(profile?.plan ?? 'free', usageRec?.count ?? 0);
      if (quota.exceeded) {
        setError(`Daily ${profile?.plan ?? 'free'} limit (${quota.limit} requests) reached. View plans to learn more.`);
        setIsStreaming(false);
        return;
      }

      if (saveHistory && !activeConvId) {
        activeConvId = await createConversation(
          user.uid,
          buildConversationTitle(promptText),
          activeModelId,
          'chat',
          projectId
        );
        navigate(`/chat/${activeConvId}`, { replace: true });
      }

      const attachmentNames = currentFiles.map((f) => f.name);
      if (currentFiles.length > 0) {
        await Promise.all(currentFiles.map((f) => uploadUserFile(user.uid, f).catch(() => null)));
      }

      const optimisticUserMsg: ChatMessage = {
        id: `temp-${Date.now()}`,
        conversationId: activeConvId || 'local',
        userId: user.uid,
        role: 'user',
        content: promptText,
        attachmentNames,
      };
      const priorHistory = messages.map((m) => ({ role: m.role, text: m.content }));
      setMessages((prev) => [...prev, optimisticUserMsg]);
      if (!overrideText) setInput('');
      setFiles([]);

      if (saveHistory && activeConvId) {
        await addMessage(user.uid, activeConvId, 'user', promptText, attachmentNames);
      }

      const controller = new AbortController();
      abortRef.current = controller;

      let assembled = '';
      await streamAIResponse({
        prompt: promptText,
        tool: 'chat',
        modelId: activeModelId,
        thinkingLevel,
        systemPrompt: projectSystemPrompt,
        history: priorHistory,
        files: currentFiles,
        signal: controller.signal,
        onDelta: (chunk) => {
          assembled += chunk;
          setStreamingText(assembled);
        },
      });

      await incrementDailyUsage(user.uid, 'chat').catch(() => null);

      if (assembled) {
        if (saveHistory && activeConvId) {
          await addMessage(user.uid, activeConvId, 'model', assembled, []);
          const fresh = await listMessages(user.uid, activeConvId);
          setMessages(fresh);
          void loadConversationsList();
        } else {
          setMessages((prev) => [
            ...prev,
            {
              id: `model-${Date.now()}`,
              conversationId: 'local',
              userId: user.uid,
              role: 'model',
              content: assembled,
              attachmentNames: [],
            },
          ]);
        }
      }
      setStreamingText('');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Unable to generate AI response.');
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) void sendPrompt(lastUser.content);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) setInput((prev) => `${prev} ${transcript}`.trim());
    };
    recognition.onerror = () => setError('Microphone capture failed or permission was denied.');
    recognition.start();
  };

  const confirmDeleteConversation = async () => {
    if (!user || !pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    await deleteConversation(user.uid, target.id);
    if (target.id === conversationId) navigate('/chat');
    await loadConversationsList();
  };

  const activeModelMeta = models.find((m) => m.id === selectedModel);
  const filteredConvs = conversations.filter((c) => c.title.toLowerCase().includes(searchFilter.toLowerCase()));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[calc(100vh-9.5rem)]">
      {/* Sidebar Conversations */}
      <aside className="lg:col-span-3 surface-card rounded-2xl p-4 flex flex-col gap-3 max-h-[360px] lg:max-h-[calc(100vh-9.5rem)]">
        <button
          type="button"
          onClick={() => navigate('/chat')}
          className="w-full py-2.5 px-3 rounded-xl neon-gradient text-white text-sm font-medium flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New chat</span>
        </button>

        <label htmlFor="chat-sidebar-search" className="sr-only">
          Filter conversations
        </label>
        <input
          id="chat-sidebar-search"
          value={searchFilter}
          onChange={(e) => setSearchFilter(e.target.value)}
          placeholder="Search threads..."
          className="w-full px-3 py-2 rounded-lg bg-surface-low border border-outline-variant text-xs text-on-surface placeholder-on-surface-variant focus:border-cyan focus:outline-none"
        />

        <div className="flex-1 overflow-y-auto space-y-1">
          {filteredConvs.length === 0 ? (
            <p className="text-xs text-on-surface-variant px-2 py-4">No saved threads yet.</p>
          ) : (
            filteredConvs.map((c) => (
              <div
                key={c.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  c.id === conversationId ? 'bg-surface-high text-on-surface' : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {editingId === c.id ? (
                  <div className="flex items-center gap-1 flex-1 min-w-0">
                    <input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-void border border-cyan text-xs text-on-surface"
                      aria-label="Rename conversation"
                    />
                    <button
                      type="button"
                      aria-label="Save title"
                      onClick={async () => {
                        await renameConversation(c.id, editTitle);
                        setEditingId(null);
                        await loadConversationsList();
                      }}
                      className="p-1 text-cyan"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(`/chat/${c.id}`)}
                    className="flex-1 min-w-0 text-left truncate text-xs font-medium"
                  >
                    {c.title}
                  </button>
                )}

                {editingId !== c.id && (
                  <div className="flex items-center gap-1 opacity-70 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      aria-label={`Rename ${c.title}`}
                      onClick={() => {
                        setEditingId(c.id);
                        setEditTitle(c.title);
                      }}
                      className="p-1 hover:text-cyan"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${c.title}`}
                      onClick={() => setPendingDelete(c)}
                      className="p-1 hover:text-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Panel */}
      <section className="lg:col-span-9 surface-card rounded-2xl flex flex-col overflow-hidden min-h-[540px] max-h-[calc(100vh-9.5rem)]">
        <div className="px-5 py-3 border-b border-outline-variant flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-semibold text-sm text-on-surface truncate">NEXORA Chat</h1>
            {projectSystemPrompt && <span className="text-xs text-cyan">Project context active</span>}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="chat-model-select" className="sr-only">
              Select AI model
            </label>
            <select
              id="chat-model-select"
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-xs font-medium text-on-surface focus:border-cyan focus:outline-none"
            >
              {models.length === 0 ? (
                <option value="">No configured models</option>
              ) : (
                models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))
              )}
            </select>

            {activeModelMeta?.supportsThinkingLevel && (
              <>
                <label htmlFor="chat-thinking-select" className="sr-only">
                  Reasoning depth
                </label>
                <select
                  id="chat-thinking-select"
                  value={thinkingLevel}
                  onChange={(e) => setThinkingLevel(e.target.value as ThinkingLevel)}
                  className="px-2.5 py-1.5 rounded-lg bg-surface-low border border-outline-variant text-xs text-on-surface-variant focus:border-cyan focus:outline-none"
                >
                  <option value="low">Fast</option>
                  <option value="medium">Balanced</option>
                  <option value="high">Deep</option>
                </select>
              </>
            )}
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
              {error}
            </div>
          )}

          {loadingMsgs ? (
            <div className="text-sm text-on-surface-variant">Loading conversation...</div>
          ) : messages.length === 0 && !streamingText ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 gap-5">
              <NeuralOrb3D size="sm" active={isStreaming} />
              <div className="space-y-1.5 max-w-md">
                <h2 className="font-headline text-2xl">Start a conversation</h2>
                <p className="text-sm text-on-surface-variant">
                  Ask engineering questions, attach a PDF or diagram, or request production-ready code.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-lg">
                {[
                  'Explain transformer self-attention clearly',
                  'Design a REST API rate limiter in TypeScript',
                  'Compare B-trees and LSM-trees',
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setInput(suggestion)}
                    className="px-3.5 py-2 rounded-lg border border-outline-variant bg-surface-low hover:border-cyan/60 text-xs text-on-surface transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-3xl rounded-2xl p-4 ${
                      m.role === 'user'
                        ? 'bg-primary text-white'
                        : 'bg-surface-low border border-outline-variant text-on-surface'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <div className="space-y-2">
                        <p className="text-sm whitespace-pre-wrap leading-relaxed">{m.content}</p>
                        {m.attachmentNames.length > 0 && (
                          <p className="text-xs opacity-80">Attached: {m.attachmentNames.join(', ')}</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <MarkdownRenderer content={m.content} />
                        <div className="flex items-center gap-4 pt-2 border-t border-outline-variant/60 text-xs text-on-surface-variant">
                          <button
                            type="button"
                            onClick={() => void handleCopy(m.id, m.content)}
                            className="inline-flex items-center gap-1 hover:text-cyan transition-colors"
                          >
                            {copiedId === m.id ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === m.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isStreaming}
                            onClick={handleRegenerate}
                            className="inline-flex items-center gap-1 hover:text-cyan transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Regenerate</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {streamingText && (
                <div className="flex justify-start">
                  <div className="max-w-3xl rounded-2xl p-4 bg-surface-low border border-cyan/40">
                    <MarkdownRenderer content={streamingText} />
                  </div>
                </div>
              )}

              {isStreaming && !streamingText && (
                <div className="text-xs text-cyan px-2">Generating response via Gemini...</div>
              )}
            </>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt();
          }}
          className="p-4 border-t border-outline-variant space-y-2.5 bg-surface"
        >
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((file, idx) => (
                <span
                  key={`${file.name}-${idx}`}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-surface-container border border-outline-variant text-xs text-on-surface"
                >
                  <span className="truncate max-w-[180px]">{file.name}</span>
                  <span className="text-on-surface-variant tabular-nums">{formatFileSize(file.size)}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove ${file.name}`}
                    className="text-on-surface-variant hover:text-error"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2 p-2 rounded-xl bg-surface-low border border-outline-variant focus-within:border-cyan">
            <label className="p-2 rounded-lg text-on-surface-variant hover:text-cyan cursor-pointer shrink-0" aria-label="Attach files">
              <Paperclip className="w-4 h-4" />
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.txt,.md,.csv,.json"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>

            <label htmlFor="chat-prompt-input" className="sr-only">
              Message NEXORA AI
            </label>
            <textarea
              id="chat-prompt-input"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendPrompt();
                }
              }}
              placeholder="Message NEXORA AI... (Enter to send, Shift+Enter for new line)"
              className="flex-1 bg-transparent border-none text-sm text-on-surface placeholder-on-surface-variant focus:outline-none resize-none max-h-36 py-2"
            />

            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Voice input"
              className="p-2 rounded-lg text-on-surface-variant hover:text-cyan shrink-0"
            >
              <Mic className="w-4 h-4" />
            </button>

            {isStreaming ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop generation"
                className="p-2.5 rounded-lg bg-error text-white shrink-0"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="p-2.5 rounded-lg neon-gradient text-white shrink-0 disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete conversation"
        description={`Delete "${pendingDelete?.title ?? ''}" and all of its messages? This action cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDeleteConversation()}
      />
    </div>
  );
}
