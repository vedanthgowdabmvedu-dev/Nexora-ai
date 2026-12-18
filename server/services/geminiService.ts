import { GoogleGenAI } from '@google/genai';
import type { AIProvider, GenerateInput } from './aiProvider.ts';
import type { ProviderModel, UploadedAttachment } from '../types.ts';

const MODEL_CATALOG: Record<string, Omit<ProviderModel, 'id' | 'provider'>> = {
  'gemini-4-hydrogen': {
    label: 'Gemini 4 Hydrogen',
    supportsVision: true,
    supportsDocuments: true,
    supportsThinkingLevel: true,
    description: 'Primary multimodal model for chat, coding, documents, and vision.',
  },
  'gemini-3.5-flash-lite': {
    label: 'Gemini 3.5 Flash-Lite',
    supportsVision: true,
    supportsDocuments: true,
    supportsThinkingLevel: false,
    description: 'Ultra-low-latency model for fast Q&A and lightweight drafts.',
  },
};

type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image'; mime_type: string; data: string }
  | { type: 'document'; mime_type: string; data: string };

type InteractionStepInput =
  | { type: 'user_input'; content: ContentPart[] }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> };

function attachmentToPart(att: UploadedAttachment): ContentPart {
  if (att.mimeType.startsWith('image/')) {
    return {
      type: 'image',
      mime_type: att.mimeType,
      data: att.dataBase64,
    };
  }
  if (att.mimeType === 'application/pdf') {
    return {
      type: 'document',
      mime_type: 'application/pdf',
      data: att.dataBase64,
    };
  }
  const safeName = att.fileName.replace(/[\r\n]/g, ' ').slice(0, 120);
  return {
    type: 'text',
    text: `Attached file (${safeName}):\n${att.textContent ?? ''}`,
  };
}

function buildInput(input: GenerateInput): string | ContentPart[] | InteractionStepInput[] {
  const userParts: ContentPart[] = [];
  for (const att of input.attachments ?? []) {
    userParts.push(attachmentToPart(att));
  }
  userParts.push({ type: 'text', text: input.prompt });

  const history = (input.history ?? []).filter((turn) => turn.text.trim().length > 0);
  if (history.length === 0) {
    return userParts.length === 1 && userParts[0].type === 'text' ? input.prompt : userParts;
  }

  const steps: InteractionStepInput[] = history.map((turn) =>
    turn.role === 'user'
      ? { type: 'user_input', content: [{ type: 'text', text: turn.text }] }
      : { type: 'model_output', content: [{ type: 'text', text: turn.text }] }
  );
  steps.push({ type: 'user_input', content: userParts });
  return steps;
}

export class GeminiProvider implements AIProvider {
  readonly id = 'gemini' as const;
  readonly label = 'Google Gemini';
  private client: GoogleGenAI | null = null;
  private cachedKey = '';

  isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  }

  private getClient(): GoogleGenAI {
    const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
    if (!apiKey) {
      const err = new Error(
        'GEMINI_API_KEY is not configured. Configure it in Settings > Secrets to enable real Gemini AI responses.'
      ) as Error & { code: string; status: number };
      err.code = 'GEMINI_API_KEY_MISSING';
      err.status = 503;
      throw err;
    }
    if (!this.client || this.cachedKey !== apiKey) {
      this.client = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      this.cachedKey = apiKey;
    }
    return this.client;
  }

  getDefaultModel(): string {
    const configured = process.env.GEMINI_DEFAULT_MODEL?.trim();
    if (configured && configured in MODEL_CATALOG) return configured;
    return 'gemini-4-hydrogen';
  }

  listModels(): ProviderModel[] {
    if (!this.isConfigured()) return [];
    const allowedRaw = process.env.GEMINI_ALLOWED_MODELS?.trim();
    const allowedIds = allowedRaw
      ? allowedRaw
          .split(',')
          .map((s) => s.trim())
          .filter((id) => id.length > 0 && id in MODEL_CATALOG)
      : Object.keys(MODEL_CATALOG);

    const ids = allowedIds.length > 0 ? allowedIds : ['gemini-4-hydrogen'];
    return ids.map((id) => ({
      id,
      provider: 'gemini',
      ...MODEL_CATALOG[id],
    }));
  }

  private normalizeError(error: unknown): never {
    const raw = error instanceof Error ? error.message : String(error);
    const wrapped = new Error(raw) as Error & { status?: number; code?: string };
    const lower = raw.toLowerCase();

    if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('rate limit')) {
      wrapped.status = 429;
      wrapped.code = 'GEMINI_RATE_LIMIT';
      wrapped.message = 'Gemini API rate limit or quota exceeded. Please wait a moment and try again.';
    } else if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('api key')) {
      wrapped.status = 403;
      wrapped.code = 'GEMINI_AUTH_ERROR';
      wrapped.message = 'The configured Gemini API key was rejected. Check GEMINI_API_KEY in Settings > Secrets.';
    } else if (lower.includes('not_found') || lower.includes('404')) {
      wrapped.status = 404;
      wrapped.code = 'GEMINI_MODEL_NOT_FOUND';
      wrapped.message = 'The requested Gemini model is unavailable. Try selecting Gemini 4 Hydrogen.';
    } else if (!wrapped.status) {
      wrapped.status = 502;
      wrapped.code = 'GEMINI_UPSTREAM_ERROR';
    }
    throw wrapped;
  }

  async generate(input: GenerateInput): Promise<{ text: string; model: string }> {
    const ai = this.getClient();
    const model = input.modelId || this.getDefaultModel();
    const supportsThinking = Boolean(MODEL_CATALOG[model]?.supportsThinkingLevel);

    try {
      const params: Record<string, unknown> = {
        model,
        input: buildInput(input),
        store: false,
      };
      if (input.systemInstruction) {
        params.system_instruction = input.systemInstruction;
      }
      if (supportsThinking && input.thinkingLevel) {
        params.generation_config = { thinking_level: input.thinkingLevel };
      }

      const interaction = await ai.interactions.create(params as Parameters<typeof ai.interactions.create>[0]);
      const text = (interaction as { output_text?: string }).output_text ?? '';
      return { text, model };
    } catch (error) {
      this.normalizeError(error);
    }
  }

  async *generateStream(input: GenerateInput): AsyncGenerator<string, void, unknown> {
    const ai = this.getClient();
    const model = input.modelId || this.getDefaultModel();
    const supportsThinking = Boolean(MODEL_CATALOG[model]?.supportsThinkingLevel);

    try {
      const params: Record<string, unknown> = {
        model,
        input: buildInput(input),
        stream: true,
        store: false,
      };
      if (input.systemInstruction) {
        params.system_instruction = input.systemInstruction;
      }
      if (supportsThinking && input.thinkingLevel) {
        params.generation_config = { thinking_level: input.thinkingLevel };
      }

      const stream = (await ai.interactions.create(
        params as Parameters<typeof ai.interactions.create>[0]
      )) as AsyncIterable<{
        event_type?: string;
        delta?: { type?: string; text?: string };
      }>;

      for await (const event of stream) {
        if (input.signal?.aborted) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          yield event.delta.text;
        }
      }
    } catch (error) {
      this.normalizeError(error);
    }
  }

  async verifyLiveConnectivity(): Promise<{ model: string; latencyMs: number; reply: string }> {
    const model = this.getDefaultModel();
    const start = Date.now();
    const result = await this.generate({
      modelId: model,
      prompt: 'Reply with the single word ONLINE.',
      thinkingLevel: 'low',
    });
    return {
      model,
      latencyMs: Date.now() - start,
      reply: result.text.trim(),
    };
  }
}

export const geminiProvider = new GeminiProvider();
