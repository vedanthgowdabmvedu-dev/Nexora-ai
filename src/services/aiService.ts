import { auth } from '../firebase/config';
import type { AIToolId, HealthResponse, ProviderModel, ProviderStatus, ThinkingLevel } from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to connect to Gemini AI.');
  const token = await user.getIdToken();
  return { Authorization: `Bearer ${token}` };
}

export async function fetchHealthStatus(): Promise<HealthResponse> {
  const res = await fetch('/api/health');
  const data = (await res.json()) as HealthResponse;
  return data;
}

export async function testGeminiConnectivity(): Promise<{
  connected: boolean;
  model: string;
  latencyMs: number;
  reply: string;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/health/gemini', { headers });
  const data = (await res.json()) as {
    connected: boolean;
    model: string;
    latencyMs: number;
    reply: string;
    message?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || 'Gemini connectivity check failed.');
  }
  return data;
}

export async function fetchConfiguredModels(): Promise<{
  configured: boolean;
  missingGeminiKey: boolean;
  defaultModel: string;
  models: ProviderModel[];
  providers: ProviderStatus[];
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/ai/models', { headers });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'Unable to load configured AI models.');
  }
  return data;
}

export interface StreamAIOptions {
  prompt: string;
  tool: AIToolId;
  modelId?: string;
  thinkingLevel?: ThinkingLevel;
  systemPrompt?: string;
  history?: Array<{ role: 'user' | 'model'; text: string }>;
  files?: File[];
  signal?: AbortSignal;
  onDelta: (chunk: string) => void;
}

export async function streamAIResponse(options: StreamAIOptions): Promise<string> {
  const headers = await getAuthHeaders();
  const form = new FormData();
  form.append('prompt', options.prompt);
  form.append('tool', options.tool);
  if (options.modelId) form.append('modelId', options.modelId);
  if (options.thinkingLevel) form.append('thinkingLevel', options.thinkingLevel);
  if (options.systemPrompt) form.append('systemPrompt', options.systemPrompt);
  if (options.history?.length) {
    form.append('history', JSON.stringify(options.history.slice(-24)));
  }
  for (const file of options.files ?? []) {
    form.append('files', file);
  }

  const res = await fetch('/api/ai/stream', {
    method: 'POST',
    headers,
    body: form,
    signal: options.signal,
  });

  if (!res.ok || !res.body) {
    let message = `AI request failed (${res.status}).`;
    try {
      const errJson = (await res.json()) as { message?: string };
      if (errJson.message) message = errJson.message;
    } catch {
      // Keep default message
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop() ?? '';

    for (const block of events) {
      const trimmed = block.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      const event = JSON.parse(jsonStr) as { type: string; text?: string; message?: string };
      if (event.type === 'delta' && event.text) {
        fullText += event.text;
        options.onDelta(event.text);
      } else if (event.type === 'error') {
        throw new Error(event.message || 'AI streaming failed.');
      }
    }
  }

  return fullText;
}
