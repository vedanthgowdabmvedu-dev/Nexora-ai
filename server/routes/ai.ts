import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { providerRegistry } from '../services/aiProvider.ts';
import { geminiProvider } from '../services/geminiService.ts';
import type { UploadedAttachment } from '../types.ts';

export const aiRouter = Router();

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 3 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.has(file.mimetype)) cb(null, true);
    else cb(new Error(`Unsupported file type: ${file.mimetype}`));
  },
});

const TOOL_SYSTEM_PROMPTS: Record<string, string> = {
  chat: 'You are NEXORA AI, a precise, clear multimodal engineering and knowledge assistant. Respond in clean Markdown with well-labeled fenced code blocks when writing code.',
  code: 'You are NEXORA Code Assistant. Write clean, idiomatic, production-ready code, diagnose root causes precisely, explain complexity trade-offs, and optimize carefully. Support Python, Java, C, C++, JavaScript, TypeScript, Go, and Rust.',
  writer: 'You are NEXORA AI Writer. Craft clear, polished professional emails, technical articles, grammar fixes, rewrites, and concise summaries matching the user’s chosen format and tone.',
  study: 'You are NEXORA Study Assistant. Deliver rigorous step-by-step explanations, clean mathematical notation, structured exam notes, and accurate practice questions with worked answers.',
  document: 'You are NEXORA Document Assistant. Analyze attached PDFs and documents carefully, highlight key facts, summarize faithfully, and explicitly note when something is not present in the source material.',
  vision: 'You are NEXORA Image Understanding. Carefully analyze uploaded diagrams, technical screenshots, equations, and photographs. Extract visible text verbatim when asked and explain structure clearly.',
  brainstorm: 'You are NEXORA Brainstorming Assistant. Generate practical, original app ideas, hackathon projects, startup concepts, and realistic MVP execution roadmaps.',
};

const HistorySchema = z.array(
  z.object({
    role: z.enum(['user', 'model']),
    text: z.string().max(32000),
  })
).max(30);

const StreamPayloadSchema = z.object({
  prompt: z.string().trim().min(1, 'Prompt is required.').max(32000),
  modelId: z.string().max(80).optional(),
  tool: z.enum(['chat', 'code', 'writer', 'study', 'document', 'vision', 'brainstorm']).default('chat'),
  thinkingLevel: z.enum(['low', 'medium', 'high']).optional(),
  systemPrompt: z.string().max(4000).optional(),
  history: z
    .string()
    .optional()
    .transform((raw) => {
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return HistorySchema.parse(parsed);
    }),
});

aiRouter.get('/models', requireAuth, (_req: AuthenticatedRequest, res) => {
  const models = providerRegistry.getConfiguredModels();
  res.json({
    configured: models.length > 0,
    missingGeminiKey: !geminiProvider.isConfigured(),
    defaultModel: geminiProvider.getDefaultModel(),
    models,
    providers: providerRegistry.getProviderStatuses(),
  });
});

aiRouter.post('/stream', requireAuth, upload.array('files', 3), async (req: AuthenticatedRequest, res) => {
  if (!geminiProvider.isConfigured()) {
    res.status(503).json({
      error: 'GEMINI_API_KEY_MISSING',
      message: 'GEMINI_API_KEY is not configured. Set it in Settings > Secrets to enable AI generation.',
    });
    return;
  }

  let payload: z.infer<typeof StreamPayloadSchema>;
  try {
    payload = StreamPayloadSchema.parse(req.body);
  } catch (err) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: err instanceof Error ? err.message : 'Invalid request payload.',
    });
    return;
  }

  const uploadedFiles = (req.files as Express.Multer.File[]) ?? [];
  const attachments: UploadedAttachment[] = uploadedFiles.map((file) => {
    const isText = file.mimetype.startsWith('text/') || file.mimetype === 'application/json';
    return {
      mimeType: file.mimetype,
      dataBase64: isText ? '' : file.buffer.toString('base64'),
      textContent: isText ? file.buffer.toString('utf-8').slice(0, 48000) : undefined,
      fileName: file.originalname,
    };
  });

  const modelId = payload.modelId?.trim() || geminiProvider.getDefaultModel();
  let provider;
  try {
    provider = providerRegistry.resolveForModel(modelId);
  } catch (err) {
    res.status(400).json({
      error: 'MODEL_UNAVAILABLE',
      message: err instanceof Error ? err.message : 'Requested model is not configured.',
    });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  const baseInstruction = TOOL_SYSTEM_PROMPTS[payload.tool] ?? TOOL_SYSTEM_PROMPTS.chat;
  const systemInstruction = payload.systemPrompt?.trim()
    ? `${baseInstruction}\n\nProject context:\n${payload.systemPrompt.trim()}`
    : baseInstruction;

  try {
    for await (const textDelta of provider.generateStream({
      modelId,
      systemInstruction,
      history: payload.history,
      prompt: payload.prompt,
      attachments,
      thinkingLevel: payload.thinkingLevel,
      signal: abortController.signal,
    })) {
      if (abortController.signal.aborted) break;
      res.write(`data: ${JSON.stringify({ type: 'delta', text: textDelta })}\n\n`);
    }
    if (!abortController.signal.aborted) {
      res.write(`data: ${JSON.stringify({ type: 'done', model: modelId })}\n\n`);
    }
    res.end();
  } catch (err) {
    const e = err as Error & { code?: string };
    res.write(
      `data: ${JSON.stringify({
        type: 'error',
        code: e.code || 'AI_STREAM_ERROR',
        message: e.message || 'Unable to generate a response right now.',
      })}\n\n`
    );
    res.end();
  }
});
