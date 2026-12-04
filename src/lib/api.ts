import type {
  CareerDiscoveryResult,
  CareerPlanBundle,
  StudentProfile,
  WeeklyPlanDay,
} from '../types';

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    code?: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

const REQUEST_TIMEOUT_MS = 60_000;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      code?: string;
      retryAfterSeconds?: number;
    } & T;

    if (!response.ok) {
      const retryHeader = response.headers.get('Retry-After');
      const retryAfterSeconds =
        data.retryAfterSeconds ??
        (retryHeader && !Number.isNaN(Number(retryHeader)) ? Number(retryHeader) : undefined);

      throw new ApiError(
        data.error || `Request failed with status ${response.status}`,
        response.status,
        data.code,
        retryAfterSeconds
      );
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(
        'The request timed out while waiting for Gemini AI. Please click Retry to try again.',
        408,
        'TIMEOUT'
      );
    }
    throw new ApiError(
      err instanceof Error ? err.message : 'Network error. Please check your connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export function discoverCareersApi(
  profile: StudentProfile,
  forceRefresh = false
): Promise<CareerDiscoveryResult> {
  return postJson<CareerDiscoveryResult>('/api/career/discover', { profile, forceRefresh });
}

export function generateCareerPlanApi(
  profile: StudentProfile,
  targetCareer: string,
  forceRefresh = false
): Promise<CareerPlanBundle> {
  return postJson<CareerPlanBundle>('/api/career/plan', {
    profile,
    targetCareer,
    forceRefresh,
  });
}

export function regenerateWeeklyPlanApi(
  profile: StudentProfile,
  targetCareer: string,
  focusTopic?: string,
  forceRefresh = false
): Promise<{ weeklyPlan: WeeklyPlanDay[] }> {
  return postJson<{ weeklyPlan: WeeklyPlanDay[] }>('/api/career/weekly-plan', {
    profile,
    targetCareer,
    focusTopic,
    forceRefresh,
  });
}

export function sendAssistantChatApi(params: {
  message: string;
  history: { role: 'user' | 'assistant'; content: string }[];
  profile: StudentProfile | null;
  targetCareer: string | null;
}): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/assistant/chat', params);
}
