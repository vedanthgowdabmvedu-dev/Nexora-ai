import { Router } from 'express';
import { geminiProvider } from '../services/geminiService.ts';
import { providerRegistry } from '../services/aiProvider.ts';
import { isAuthVerifierReady, requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const geminiConfigured = geminiProvider.isConfigured();
  const firebaseReady = isAuthVerifierReady();
  const missingConfig: string[] = [];
  if (!geminiConfigured) missingConfig.push('GEMINI_API_KEY');
  if (!firebaseReady) missingConfig.push('FIREBASE_CONFIG');

  res.status(geminiConfigured && firebaseReady ? 200 : 503).json({
    status: geminiConfigured && firebaseReady ? 'ok' : 'degraded',
    timestamp: new Date().toISOString(),
    config: {
      geminiConfigured,
      firebaseReady,
      defaultModel: geminiProvider.getDefaultModel(),
      missingConfig,
      providers: providerRegistry.getProviderStatuses(),
    },
  });
});

healthRouter.get('/gemini', requireAuth, async (_req: AuthenticatedRequest, res) => {
  if (!geminiProvider.isConfigured()) {
    res.status(503).json({
      connected: false,
      error: 'GEMINI_API_KEY_MISSING',
      message: 'GEMINI_API_KEY is not configured. Set it in Settings > Secrets to connect Gemini.',
    });
    return;
  }

  try {
    const result = await geminiProvider.verifyLiveConnectivity();
    res.json({
      connected: true,
      model: result.model,
      latencyMs: result.latencyMs,
      reply: result.reply,
    });
  } catch (err) {
    const e = err as Error & { status?: number; code?: string };
    res.status(e.status || 502).json({
      connected: false,
      error: e.code || 'GEMINI_CONNECTION_FAILED',
      message: e.message,
    });
  }
});
