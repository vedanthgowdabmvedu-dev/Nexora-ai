import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Play, Square, Upload, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { fetchConfiguredModels, streamAIResponse } from '../../services/aiService';
import { getTodayUsageRecord, incrementDailyUsage } from '../../services/dbService';
import { uploadUserFile } from '../../services/storageService';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { computeQuotaState, formatFileSize, validateUploadFiles } from '../../utils/validators';
import type { AIToolId, ProviderModel } from '../../types';

interface ToolWorkspaceProps {
  tool: AIToolId;
  title: string;
  subtitle: string;
  inputLabel: string;
  promptPlaceholder: string;
  presets: Array<{ label: string; prefix: string }>;
  optionsLabel?: string;
  options?: string[];
  acceptFiles?: string;
}

export function ToolWorkspace({
  tool,
  title,
  subtitle,
  inputLabel,
  promptPlaceholder,
  presets,
  optionsLabel,
  options,
  acceptFiles,
}: ToolWorkspaceProps) {
  const { user, profile, preferences } = useAuth();
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedOption, setSelectedOption] = useState(options?.[0] ?? '');
  const [prompt, setPrompt] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [output, setOutput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchConfiguredModels()
      .then((res) => {
        if (!active) return;
        setModels(res.models);
        const preferred = res.models.find((m) => m.id === preferences?.defaultModel);
        setSelectedModel(preferred?.id ?? res.models[0]?.id ?? '');
        if (res.missingGeminiKey) {
          setError('GEMINI_API_KEY is not configured. Add it in Settings > Secrets to run this tool.');
        }
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load AI models.');
      });
    return () => {
      active = false;
    };
  }, [user, preferences?.defaultModel]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;
    const merged = [...files, ...picked];
    const err = validateUploadFiles(merged);
    if (err) {
      setError(err);
      return;
    }
    setError('');
    setFiles(merged);
  };

  const run = async (prefix = '') => {
    if (!user || busy) return;
    if (models.length === 0) {
      setError('No AI models are configured yet. Add GEMINI_API_KEY in Settings > Secrets.');
      return;
    }
    const baseText = `${prefix}${prompt}`.trim();
    if (!baseText && files.length === 0) {
      setError('Enter your input or attach a file before running.');
      return;
    }

    const composedPrompt = [
      selectedOption ? `Mode/Context: ${selectedOption}` : '',
      baseText || 'Analyze the attached file carefully and summarize the key findings.',
    ]
      .filter(Boolean)
      .join('\n\n');

    setError('');
    setOutput('');
    setBusy(true);

    try {
      const usageRec = await getTodayUsageRecord(user.uid).catch(() => null);
      const quota = computeQuotaState(profile?.plan ?? 'free', usageRec?.count ?? 0);
      if (quota.exceeded) {
        setError(`Daily ${profile?.plan ?? 'free'} limit (${quota.limit} requests) reached.`);
        setBusy(false);
        return;
      }

      if (files.length > 0) {
        await Promise.all(files.map((f) => uploadUserFile(user.uid, f).catch(() => null)));
      }

      const controller = new AbortController();
      abortRef.current = controller;

      await streamAIResponse({
        tool,
        modelId: selectedModel || models[0].id,
        prompt: composedPrompt,
        files,
        signal: controller.signal,
        onDelta: (chunk) => setOutput((prev) => prev + chunk),
      });

      await incrementDailyUsage(user.uid, tool).catch(() => null);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Generation failed.');
      }
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  };

  const copyOutput = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-headline text-3xl">{title}</h1>
          <p className="text-sm text-on-surface-variant">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {options && optionsLabel && (
            <div className="flex items-center gap-2">
              <label htmlFor={`${tool}-option-select`} className="text-xs text-on-surface-variant">
                {optionsLabel}
              </label>
              <select
                id={`${tool}-option-select`}
                value={selectedOption}
                onChange={(e) => setSelectedOption(e.target.value)}
                className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-sm text-on-surface focus:border-cyan focus:outline-none"
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          <select
            aria-label="Select Gemini model"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="px-3 py-2 rounded-lg bg-surface border border-outline-variant text-xs font-medium text-on-surface focus:border-cyan focus:outline-none"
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
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 surface-card rounded-2xl p-5 flex flex-col gap-4">
          {acceptFiles && (
            <div className="space-y-2">
              <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-outline hover:border-cyan/70 bg-surface-low cursor-pointer transition-colors text-center">
                <Upload className="w-5 h-5 text-cyan" />
                <span className="text-sm font-medium text-on-surface">Upload file</span>
                <span className="text-xs text-on-surface-variant">Max 15 MB · Up to 3 files</span>
                <input type="file" multiple accept={acceptFiles} className="hidden" onChange={handleFilePick} />
              </label>

              {files.length > 0 && (
                <div className="space-y-1.5">
                  {files.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface-low border border-outline-variant text-xs"
                    >
                      <span className="truncate max-w-[180px] text-on-surface">{f.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-on-surface-variant tabular-nums">{formatFileSize(f.size)}</span>
                        <button
                          type="button"
                          onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Remove ${f.name}`}
                          className="text-on-surface-variant hover:text-error"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex-1 flex flex-col gap-1.5">
            <label htmlFor={`${tool}-prompt`} className="text-xs font-medium text-on-surface-variant">
              {inputLabel}
            </label>
            <textarea
              id={`${tool}-prompt`}
              rows={9}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={promptPlaceholder}
              className="flex-1 w-full rounded-xl bg-surface-low border border-outline-variant p-4 text-sm font-code text-on-surface placeholder-on-surface-variant focus:border-cyan focus:outline-none resize-y"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={busy}
                onClick={() => void run(preset.prefix)}
                className="px-3 py-1.5 rounded-lg bg-surface-container border border-outline-variant hover:border-cyan/60 text-xs font-medium text-on-surface disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void run()}
              className="flex-1 py-2.5 rounded-xl neon-gradient text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Play className="w-4 h-4" />
              <span>{busy ? 'Generating...' : 'Run with Gemini'}</span>
            </button>
            {busy && (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop generation"
                className="px-4 py-2.5 rounded-xl bg-error text-white"
              >
                <Square className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 surface-card rounded-2xl p-6 flex flex-col min-h-[460px]">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-outline-variant">
            <span className="text-xs font-medium text-on-surface-variant">Output</span>
            <button
              type="button"
              disabled={!output}
              onClick={copyOutput}
              className="inline-flex items-center gap-1.5 text-xs text-on-surface-variant hover:text-cyan disabled:opacity-40"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-xl bg-error/12 border border-error/40 text-error text-sm">
              {error}
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {output ? (
              <MarkdownRenderer content={output} />
            ) : busy ? (
              <p className="text-sm text-cyan">Streaming response from Gemini...</p>
            ) : (
              <p className="text-sm text-on-surface-variant">
                Run a prompt or quick action on the left to stream real Gemini output here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
