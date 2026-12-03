import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import { config, isApiKeyConfigured, ROOT_DIR } from './config.js';
import { aiRouter } from './routes/ai.js';
import { workspaceRouter } from './routes/workspace.js';
import { GeminiServiceError, verifyAndListModels } from './services/gemini.js';

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

app.use(
  cors({
    origin: config.nodeEnv === 'production' ? true : config.corsOrigin,
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many AI requests in a short window. Please wait a minute and try again.',
    code: 'RATE_LIMIT',
  },
});

app.use('/api', generalLimiter);
app.use('/api/ai', aiLimiter);

app.get('/api/health', async (_req, res) => {
  const keyConfigured = isApiKeyConfigured();
  const modelState = keyConfigured ? await verifyAndListModels() : null;

  res.json({
    status: 'ok',
    apiKeyConfigured: keyConfigured,
    configuredModel: config.geminiModel,
    activeModel: modelState?.activeModel || config.geminiModel,
    modelVerified: modelState?.verified ?? false,
    warning: modelState?.warning || null,
  });
});

app.get('/api/models', async (_req, res) => {
  const state = await verifyAndListModels(true);
  res.json({
    apiKeyConfigured: isApiKeyConfigured(),
    configuredModel: state.configuredModel,
    activeModel: state.activeModel,
    verified: state.verified,
    warning: state.warning || null,
    models: state.availableModels,
  });
});

app.use('/api/ai', aiRouter);
app.use('/api', workspaceRouter);

// Serve built client in production
const clientDist = path.join(ROOT_DIR, 'dist', 'client');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Centralized error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        error: 'Uploaded file is too large. Maximum file size is 8 MB.',
        code: 'FILE_TOO_LARGE',
      });
      return;
    }
    res.status(400).json({ error: err.message, code: 'UPLOAD_ERROR' });
    return;
  }

  if (err instanceof GeminiServiceError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again.',
    code: 'INTERNAL_ERROR',
  });
});

app.listen(config.port, () => {
  console.log(`EduMate AI server running on http://localhost:${config.port}`);
  console.log(
    `Gemini API key: ${isApiKeyConfigured() ? 'Configured' : 'Not configured (.env missing GEMINI_API_KEY)'}`
  );
  console.log(`Configured Gemini model: ${config.geminiModel}`);
});
