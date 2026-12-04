import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  CareerDiscoveryResult,
  CareerPlanBundle,
  LearningResource,
  ProjectSuggestion,
  RoadmapMonth,
  SkillRecommendation,
  StudentProfile,
  WeeklyPlanDay,
} from '../src/types.ts';

const MODEL_NAME = 'gemini-4-hydrogen';
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes for identical successful requests

const inFlightRequests = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, { value: unknown; expiresAt: number }>();

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.'),
      { statusCode: 500, code: 'MISSING_API_KEY' }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface ParsedErrorInfo {
  status?: number;
  message: string;
  retryDelayMs?: number;
  isRateLimit: boolean;
  isRetryable: boolean;
}

function parseRetryDelayMs(details: unknown): number | undefined {
  if (!Array.isArray(details)) return undefined;
  for (const item of details) {
    if (item && typeof item === 'object' && 'retryDelay' in item) {
      const raw = String((item as { retryDelay?: unknown }).retryDelay || '');
      const match = raw.match(/(\d+(?:\.\d+)?)s/);
      if (match) {
        return Math.ceil(parseFloat(match[1]) * 1000);
      }
    }
  }
  return undefined;
}

export function extractGeminiErrorInfo(err: unknown): ParsedErrorInfo {
  let status: number | undefined;
  let message = 'An unexpected AI service error occurred.';
  let retryDelayMs: number | undefined;

  if (err && typeof err === 'object') {
    const e = err as {
      statusCode?: number;
      status?: number;
      message?: string;
      response?: { status?: number };
    };
    status = e.statusCode ?? e.status ?? e.response?.status;
    if (typeof e.message === 'string' && e.message.trim()) {
      message = e.message;
    }

    try {
      const parsed = JSON.parse(message) as {
        error?: { code?: number; message?: string; status?: string; details?: unknown };
      };
      if (parsed?.error) {
        status = parsed.error.code ?? status;
        if (parsed.error.message) {
          message = parsed.error.message;
        }
        retryDelayMs = parseRetryDelayMs(parsed.error.details);
      }
    } catch {
      // message is plain text
    }
  }

  const upperMsg = message.toUpperCase();
  const isAuthError =
    status === 400 ||
    status === 401 ||
    status === 403 ||
    status === 404 ||
    upperMsg.includes('UNAUTHENTICATED') ||
    upperMsg.includes('API_KEY_INVALID') ||
    upperMsg.includes('API KEY NOT VALID') ||
    upperMsg.includes('PERMISSION_DENIED') ||
    upperMsg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED');

  const isRateLimit =
    status === 429 ||
    upperMsg.includes('RESOURCE_EXHAUSTED') ||
    upperMsg.includes('TOO MANY REQUESTS') ||
    upperMsg.includes('QUOTA');

  const isTransientServer =
    (status !== undefined && status >= 500) ||
    upperMsg.includes('ECONNRESET') ||
    upperMsg.includes('ETIMEDOUT') ||
    upperMsg.includes('FETCH FAILED');

  return {
    status: isRateLimit ? 429 : status,
    message,
    retryDelayMs,
    isRateLimit,
    isRetryable: !isAuthError && (isRateLimit || isTransientServer),
  };
}

async function withRetry<T>(
  fn: () => Promise<T>,
  options: { retries?: number; baseDelayMs?: number; maxDelayMs?: number } = {}
): Promise<T> {
  const retries = options.retries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 1500;
  const maxDelayMs = options.maxDelayMs ?? 10000;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const info = extractGeminiErrorInfo(err);
      if (!info.isRetryable || attempt === retries) {
        break;
      }
      const expDelay = baseDelayMs * Math.pow(2, attempt);
      const jitter = Math.floor(Math.random() * 400);
      const delayMs = Math.min(
        maxDelayMs,
        info.retryDelayMs ? Math.max(expDelay, Math.min(info.retryDelayMs, maxDelayMs)) : expDelay + jitter
      );
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function runDeduplicated<T>(
  cacheKey: string,
  fn: () => Promise<T>,
  bypassCache = false
): Promise<T> {
  const now = Date.now();
  if (!bypassCache) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.value as T;
    }
  }

  const existing = inFlightRequests.get(cacheKey);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = fn()
    .then((result) => {
      responseCache.set(cacheKey, { value: result, expiresAt: Date.now() + CACHE_TTL_MS });
      return result;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
}

function makeProfileKey(profile: StudentProfile): string {
  return JSON.stringify({
    name: profile.name.trim().toLowerCase(),
    education: profile.education.trim().toLowerCase(),
    branch: profile.branch.trim().toLowerCase(),
    year: profile.year.trim().toLowerCase(),
    interests: [...profile.interests].map((s) => s.trim().toLowerCase()).sort(),
    skills: [...profile.skills].map((s) => s.trim().toLowerCase()).sort(),
    careerGoals: profile.careerGoals.trim().toLowerCase(),
    weeklyHours: profile.weeklyHours,
  });
}

function formatProfileContext(profile: StudentProfile): string {
  return [
    `Student Name: ${profile.name}`,
    `Education: ${profile.education}`,
    `Branch / Major: ${profile.branch}`,
    `Current Year: ${profile.year}`,
    `Interests: ${profile.interests.join(', ')}`,
    `Current Skills: ${profile.skills.length > 0 ? profile.skills.join(', ') : 'Beginner / None listed yet'}`,
    `Career Goals: ${profile.careerGoals}`,
    `Available Study Time: ${profile.weeklyHours} hours/week`,
  ].join('\n');
}

export async function discoverCareers(
  profile: StudentProfile,
  bypassCache = false
): Promise<CareerDiscoveryResult> {
  const cacheKey = `discover:${makeProfileKey(profile)}`;

  return runDeduplicated(
    cacheKey,
    async () => {
      const ai = getAiClient();

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Analyze this college student's profile and recommend 3 well-suited career paths:\n\n${formatProfileContext(profile)}`,
          config: {
            systemInstruction:
              'You are an empathetic, practical university career advisor for college students. Analyze the student profile carefully—their degree, branch, year, interests, current skills, and career goals—and recommend exactly 3 distinct, realistic, high-potential career options. Explain clearly why each career fits this specific student, what day-to-day work looks like, entry-level roles/internships they can target, and key skills needed.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: {
                  type: Type.STRING,
                  description:
                    'A warm, clear 2-3 sentence analysis connecting the student profile to these 3 paths.',
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      tagline: { type: Type.STRING },
                      whySuitable: { type: Type.STRING },
                      dayToDay: { type: Type.STRING },
                      entryRoles: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      keySkillsNeeded: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      growthOutlook: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'title',
                      'tagline',
                      'whySuitable',
                      'dayToDay',
                      'entryRoles',
                      'keySkillsNeeded',
                      'growthOutlook',
                    ],
                  },
                },
              },
              required: ['summary', 'recommendations'],
            },
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as {
        summary: string;
        recommendations: CareerDiscoveryResult['recommendations'];
      };

      return {
        summary: parsed.summary,
        recommendations: (parsed.recommendations || []).slice(0, 3).map((rec, idx) => ({
          ...rec,
          id: rec.id || `career-${idx + 1}`,
        })),
        generatedAt: new Date().toISOString(),
      };
    },
    bypassCache
  );
}

/**
 * Generates the entire Career Plan (6-month roadmap, weekly action plan, skills,
 * curated resources, and 6 leveled projects) in ONE single Gemini API request
 * to avoid burst rate-limit (429) spikes.
 */
export async function generateFullCareerPlan(
  profile: StudentProfile,
  targetCareer: string,
  bypassCache = false
): Promise<CareerPlanBundle> {
  const cacheKey = `plan:${makeProfileKey(profile)}:${targetCareer.trim().toLowerCase()}`;

  return runDeduplicated(
    cacheKey,
    async () => {
      const ai = getAiClient();

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Target Career: ${targetCareer}\n\n${formatProfileContext(profile)}\n\nCreate a complete, personalised career plan including:
1. A 6-month roadmap (Month 1 to Month 6) with 3 concrete milestones per month.
2. A balanced 7-day weekly action plan (Monday through Sunday) totaling roughly ${profile.weeklyHours} hours/week.
3. 6-8 recommended programming languages & technical skills across categories ("Programming Language", "Technical Skill", "Tool & Framework", "Core Concept") and priorities ("Essential", "Recommended", "Bonus").
4. 6-8 real, trusted free/freemium learning resources with valid HTTPS URLs (roadmap.sh, freecodecamp.org, developer.mozilla.org, docs.python.org, react.dev, cs50.harvard.edu, kaggle.com/learn, khanacademy.org, missing.csail.mit.edu).
5. 6 portfolio projects (2 "Beginner", 2 "Intermediate", 2 "Advanced") with 4 starter steps each.`,
          config: {
            systemInstruction:
              'You are a practical college career mentor and technical coach. Produce concise, concrete, high-signal recommendations tailored strictly to this student profile, current skills, and weeklyHours budget.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                roadmap: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      month: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      focusArea: { type: Type.STRING },
                      objective: { type: Type.STRING },
                      deliverable: { type: Type.STRING },
                      milestones: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            title: { type: Type.STRING },
                            estimatedHours: { type: Type.INTEGER },
                          },
                          required: ['id', 'title', 'estimatedHours'],
                        },
                      },
                    },
                    required: [
                      'month',
                      'title',
                      'focusArea',
                      'objective',
                      'deliverable',
                      'milestones',
                    ],
                  },
                },
                weeklyPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      theme: { type: Type.STRING },
                      focusTask: { type: Type.STRING },
                      durationMinutes: { type: Type.INTEGER },
                      resourceTip: { type: Type.STRING },
                    },
                    required: ['day', 'theme', 'focusTask', 'durationMinutes', 'resourceTip'],
                  },
                },
                skills: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      category: { type: Type.STRING },
                      priority: { type: Type.STRING },
                      reason: { type: Type.STRING },
                      learningPathTip: { type: Type.STRING },
                    },
                    required: ['id', 'name', 'category', 'priority', 'reason', 'learningPathTip'],
                  },
                },
                resources: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      provider: { type: Type.STRING },
                      format: { type: Type.STRING },
                      cost: { type: Type.STRING },
                      url: { type: Type.STRING },
                      forSkill: { type: Type.STRING },
                      description: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'title',
                      'provider',
                      'format',
                      'cost',
                      'url',
                      'forSkill',
                      'description',
                    ],
                  },
                },
                projects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      level: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      whyItHelps: { type: Type.STRING },
                      techStack: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      estimatedDuration: { type: Type.STRING },
                      steps: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      'id',
                      'title',
                      'level',
                      'summary',
                      'whyItHelps',
                      'techStack',
                      'estimatedDuration',
                      'steps',
                    ],
                  },
                },
              },
              required: ['roadmap', 'weeklyPlan', 'skills', 'resources', 'projects'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        roadmap: RoadmapMonth[];
        weeklyPlan: WeeklyPlanDay[];
        skills: SkillRecommendation[];
        resources: LearningResource[];
        projects: ProjectSuggestion[];
      };

      return {
        targetCareer,
        roadmap: (parsed.roadmap || []).map((m, idx) => ({
          ...m,
          month: m.month || idx + 1,
          milestones: (m.milestones || []).map((ms, mIdx) => ({
            ...ms,
            id: ms.id || `m${idx + 1}-task-${mIdx + 1}`,
          })),
        })),
        weeklyPlan: parsed.weeklyPlan || [],
        skills: (parsed.skills || []).map((s, idx) => ({
          ...s,
          id: s.id || `skill-${idx + 1}`,
        })),
        resources: (parsed.resources || []).map((r, idx) => ({
          ...r,
          id: r.id || `resource-${idx + 1}`,
          url: r.url?.startsWith('http') ? r.url : 'https://roadmap.sh',
        })),
        projects: (parsed.projects || []).map((p, idx) => ({
          ...p,
          id: p.id || `project-${idx + 1}`,
        })),
        generatedAt: new Date().toISOString(),
      };
    },
    bypassCache
  );
}

export async function generateWeeklyPlanOnly(
  profile: StudentProfile,
  targetCareer: string,
  focusTopic?: string,
  bypassCache = false
): Promise<WeeklyPlanDay[]> {
  const cacheKey = `weekly:${makeProfileKey(profile)}:${targetCareer.trim().toLowerCase()}:${(
    focusTopic || ''
  )
    .trim()
    .toLowerCase()}`;

  return runDeduplicated(
    cacheKey,
    async () => {
      const ai = getAiClient();

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Target Career: ${targetCareer}\n${
            focusTopic ? `Special Focus This Week: ${focusTopic}\n` : ''
          }\n${formatProfileContext(profile)}\n\nGenerate a fresh Monday-to-Sunday weekly learning plan calibrated to ${profile.weeklyHours} hours/week.`,
          config: {
            systemInstruction:
              'You are an academic & career study planner. Generate a realistic 7-day weekly study schedule (Monday through Sunday) tailored to the student profile, target career, and weeklyHours budget.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                weeklyPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      theme: { type: Type.STRING },
                      focusTask: { type: Type.STRING },
                      durationMinutes: { type: Type.INTEGER },
                      resourceTip: { type: Type.STRING },
                    },
                    required: ['day', 'theme', 'focusTask', 'durationMinutes', 'resourceTip'],
                  },
                },
              },
              required: ['weeklyPlan'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        weeklyPlan: WeeklyPlanDay[];
      };
      return parsed.weeklyPlan || [];
    },
    bypassCache
  );
}

export async function chatWithCareerAssistant(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  profile?: StudentProfile | null;
  targetCareer?: string | null;
}): Promise<string> {
  const ai = getAiClient();

  const contextBlock = params.profile
    ? `\n\nCurrent Student Context:\n${formatProfileContext(params.profile)}${
        params.targetCareer ? `\nSelected Target Career: ${params.targetCareer}` : ''
      }`
    : '\n\nNo student profile saved yet; give clear, encouraging guidance suitable for a college student.';

  const contents = [
    ...params.history.slice(-10).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    {
      role: 'user',
      parts: [{ text: params.message }],
    },
  ];

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents,
      config: {
        systemInstruction: `You are Skill-Up Buddy, a supportive, knowledgeable AI Career Companion built specifically for college students who feel overwhelmed or uncertain about careers, programming languages, internships, projects, and learning strategies.
Keep answers well-structured with concise bullet points or numbered steps when helpful, actionable for a student schedule, honest, and encouraging. Avoid jargon overload; explain technical concepts clearly.${contextBlock}`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    })
  );

  return (
    (response.text ?? '').trim() ||
    'I could not generate a response right now. Please try asking again.'
  );
}
