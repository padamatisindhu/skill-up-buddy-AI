import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  chatWithCareerAssistant,
  discoverCareers,
  extractGeminiErrorInfo,
  generateFullCareerPlan,
  generateWeeklyPlanOnly,
} from './server/gemini.ts';
import type { StudentProfile } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function validateProfile(body: unknown): { valid: true; profile: StudentProfile } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Profile payload is required.' };
  }
  const p = body as Partial<StudentProfile>;
  if (!p.name || typeof p.name !== 'string' || p.name.trim().length < 2) {
    return { valid: false, error: 'Please provide your full name (at least 2 characters).' };
  }
  if (!p.education || typeof p.education !== 'string' || !p.education.trim()) {
    return { valid: false, error: 'Please select or enter your education degree.' };
  }
  if (!p.branch || typeof p.branch !== 'string' || !p.branch.trim()) {
    return { valid: false, error: 'Please enter your branch or major.' };
  }
  if (!p.year || typeof p.year !== 'string' || !p.year.trim()) {
    return { valid: false, error: 'Please select your current year of study.' };
  }
  if (!Array.isArray(p.interests) || p.interests.length === 0) {
    return { valid: false, error: 'Please add at least one area of interest.' };
  }
  if (!p.careerGoals || typeof p.careerGoals !== 'string' || p.careerGoals.trim().length < 5) {
    return { valid: false, error: 'Please describe your career goals (at least 5 characters).' };
  }

  return {
    valid: true,
    profile: {
      name: p.name.trim(),
      education: p.education.trim(),
      branch: p.branch.trim(),
      year: p.year.trim(),
      interests: p.interests.map((s) => String(s).trim()).filter(Boolean),
      skills: Array.isArray(p.skills)
        ? p.skills.map((s) => String(s).trim()).filter(Boolean)
        : [],
      careerGoals: p.careerGoals.trim(),
      weeklyHours: Math.min(45, Math.max(2, Number(p.weeklyHours) || 10)),
    },
  };
}

function formatApiError(err: unknown): {
  status: number;
  message: string;
  code?: string;
  retryAfterSeconds?: number;
} {
  const info = extractGeminiErrorInfo(err);
  const status = info.status ?? 500;
  const rawMsg = info.message;

  if (
    status === 401 ||
    status === 403 ||
    rawMsg.includes('UNAUTHENTICATED') ||
    rawMsg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
    rawMsg.includes('API key not valid') ||
    rawMsg.includes('PERMISSION_DENIED') ||
    rawMsg.includes('API_KEY_INVALID')
  ) {
    return {
      status: status === 401 ? 401 : 403,
      code: 'API_KEY_ERROR',
      message:
        'Gemini API key is missing or invalid. Please check or select your GEMINI_API_KEY in the Settings > Secrets panel and try again.',
    };
  }

  if (status === 404 || rawMsg.includes('NOT_FOUND')) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'The configured AI model is currently unavailable. Please try again shortly.',
    };
  }

  if (info.isRateLimit || status === 429) {
    const retryAfterSeconds = info.retryDelayMs
      ? Math.max(5, Math.min(60, Math.ceil(info.retryDelayMs / 1000)))
      : 15;
    return {
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSeconds,
      message: `Gemini AI quota is temporarily busy (429 rate limit). Please wait ${retryAfterSeconds}s and click Retry — your profile and saved plans are preserved.`,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMsg || 'Failed to process AI request. Please try again.',
  };
}

function sendErrorResponse(res: Response, err: unknown) {
  const formatted = formatApiError(err);
  if (formatted.retryAfterSeconds) {
    res.setHeader('Retry-After', String(formatted.retryAfterSeconds));
  }
  res.status(formatted.status).json({
    error: formatted.message,
    code: formatted.code,
    retryAfterSeconds: formatted.retryAfterSeconds,
  });
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/career/discover', async (req: Request, res: Response) => {
  const check = validateProfile(req.body?.profile);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }

  try {
    const result = await discoverCareers(check.profile, Boolean(req.body?.forceRefresh));
    res.json(result);
  } catch (err) {
    sendErrorResponse(res, err);
  }
});

app.post('/api/career/plan', async (req: Request, res: Response) => {
  const check = validateProfile(req.body?.profile);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }

  const targetCareer =
    typeof req.body?.targetCareer === 'string' && req.body.targetCareer.trim()
      ? req.body.targetCareer.trim()
      : check.profile.careerGoals;

  try {
    const bundle = await generateFullCareerPlan(
      check.profile,
      targetCareer,
      Boolean(req.body?.forceRefresh)
    );
    res.json(bundle);
  } catch (err) {
    sendErrorResponse(res, err);
  }
});

app.post('/api/career/weekly-plan', async (req: Request, res: Response) => {
  const check = validateProfile(req.body?.profile);
  if (!check.valid) {
    res.status(400).json({ error: check.error });
    return;
  }

  const targetCareer =
    typeof req.body?.targetCareer === 'string' && req.body.targetCareer.trim()
      ? req.body.targetCareer.trim()
      : check.profile.careerGoals;
  const focusTopic =
    typeof req.body?.focusTopic === 'string' ? req.body.focusTopic.trim().slice(0, 120) : undefined;

  try {
    const weeklyPlan = await generateWeeklyPlanOnly(
      check.profile,
      targetCareer,
      focusTopic,
      Boolean(req.body?.forceRefresh)
    );
    res.json({ weeklyPlan });
  } catch (err) {
    sendErrorResponse(res, err);
  }
});

app.post('/api/assistant/chat', async (req: Request, res: Response) => {
  const rawMessage = req.body?.message;
  if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
    res.status(400).json({ error: 'Please enter a question before sending.' });
    return;
  }
  if (rawMessage.trim().length > 2000) {
    res.status(400).json({ error: 'Message is too long (maximum 2000 characters).' });
    return;
  }

  const history = Array.isArray(req.body?.history)
    ? req.body.history
        .filter(
          (item: unknown): item is { role: 'user' | 'assistant'; content: string } =>
            Boolean(
              item &&
                typeof item === 'object' &&
                'role' in item &&
                'content' in item &&
                ((item as { role: string }).role === 'user' ||
                  (item as { role: string }).role === 'assistant') &&
                typeof (item as { content: string }).content === 'string'
            )
        )
        .slice(-12)
    : [];

  const profileCheck = req.body?.profile ? validateProfile(req.body.profile) : null;
  const targetCareer =
    typeof req.body?.targetCareer === 'string' ? req.body.targetCareer.trim() : null;

  try {
    const reply = await chatWithCareerAssistant({
      message: rawMessage.trim(),
      history,
      profile: profileCheck?.valid ? profileCheck.profile : null,
      targetCareer,
    });
    res.json({ reply });
  } catch (err) {
    sendErrorResponse(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skill-Up Buddy server listening on http://localhost:${PORT}`);
  });
}

startServer();
