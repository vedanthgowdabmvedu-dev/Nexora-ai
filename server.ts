import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { providerRegistry } from './server/services/aiProvider.ts';
import { geminiProvider } from './server/services/geminiService.ts';
import { anthropicProviderStub, openAIProviderStub } from './server/services/futureProviders.ts';
import { healthRouter } from './server/routes/health.ts';
import { aiRouter } from './server/routes/ai.ts';

providerRegistry.register(geminiProvider);
providerRegistry.register(openAIProviderStub);
providerRegistry.register(anthropicProviderStub);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false, // Allows Firebase signInWithPopup inside iframes
      frameguard: false, // Allows AI Studio iframe preview
    })
  );

  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.length === 0) return cb(null, true);
        if (allowedOrigins.includes(origin)) return cb(null, true);
        return cb(null, false);
      },
      credentials: false,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests in a short window. Please wait a minute and try again.',
    },
  });

  app.use('/api', apiLimiter);
  app.use('/api/health', healthRouter);
  app.use('/api/ai', aiRouter);

  app.use('/api', (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const status = err.message?.includes('Unsupported file type') ? 400 : 400;
    res.status(status).json({
      error: 'REQUEST_ERROR',
      message: err.message || 'Invalid API request.',
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[NEXORA AI] Server running on http://0.0.0.0:${port} (${isProd ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[NEXORA AI] Failed to start server:', err);
  process.exit(1);
});
