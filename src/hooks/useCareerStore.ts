import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ApiError,
  discoverCareersApi,
  generateCareerPlanApi,
  regenerateWeeklyPlanApi,
  sendAssistantChatApi,
} from '../lib/api';
import type {
  CareerDiscoveryResult,
  CareerPlanBundle,
  ChatMessage,
  ProjectSuggestion,
  SkillStatus,
  StudentProfile,
  TrackerTask,
} from '../types';

const STORAGE_KEY = 'skill_up_buddy_workspace_v1';

interface WorkspaceState {
  profile: StudentProfile | null;
  discovery: CareerDiscoveryResult | null;
  targetCareer: string | null;
  plan: CareerPlanBundle | null;
  tasks: TrackerTask[];
  skillStatuses: Record<string, SkillStatus>;
  chatMessages: ChatMessage[];
}

export interface ErrorInfo {
  message: string;
  code?: string;
  retryAfterSeconds?: number;
  canRetry: boolean;
}

const DEFAULT_STATE: WorkspaceState = {
  profile: null,
  discovery: null,
  targetCareer: null,
  plan: null,
  tasks: [],
  skillStatuses: {},
  chatMessages: [],
};

function loadInitialState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    return {
      profile: parsed.profile ?? null,
      discovery: parsed.discovery ?? null,
      targetCareer: parsed.targetCareer ?? null,
      plan: parsed.plan ?? null,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      skillStatuses: parsed.skillStatuses ?? {},
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildTasksFromPlan(plan: CareerPlanBundle, existingTasks: TrackerTask[]): TrackerTask[] {
  const existingMap = new Map(existingTasks.map((t) => [t.id, t]));
  const customAndProjectTasks = existingTasks.filter(
    (t) => t.source === 'Custom' || t.source === 'Project' || t.source === 'Skill'
  );

  const roadmapTasks: TrackerTask[] = plan.roadmap.flatMap((month) =>
    month.milestones.map((ms) => {
      const id = `roadmap-m${month.month}-${ms.id}`;
      const prev = existingMap.get(id);
      return {
        id,
        title: `Month ${month.month}: ${ms.title}`,
        source: 'Roadmap' as const,
        category: month.focusArea,
        completed: prev?.completed ?? false,
        completedAt: prev?.completedAt,
        estimatedMinutes: Math.max(30, (ms.estimatedHours || 2) * 60),
      };
    })
  );

  const weeklyTasks: TrackerTask[] = plan.weeklyPlan.map((day) => {
    const id = `weekly-${day.day.toLowerCase()}`;
    const prev = existingMap.get(id);
    return {
      id,
      title: `${day.day}: ${day.focusTask}`,
      source: 'Weekly Plan' as const,
      category: day.theme,
      completed: prev?.completed ?? false,
      completedAt: prev?.completedAt,
      estimatedMinutes: day.durationMinutes || 60,
      dayTag: day.day,
    };
  });

  return [...weeklyTasks, ...roadmapTasks, ...customAndProjectTasks];
}

function toErrorInfo(err: unknown, fallbackMessage: string, canRetry = true): ErrorInfo {
  if (err instanceof ApiError) {
    return {
      message: err.message,
      code: err.code,
      retryAfterSeconds: err.retryAfterSeconds,
      canRetry,
    };
  }
  return {
    message: err instanceof Error ? err.message : fallbackMessage,
    canRetry,
  };
}

export function useCareerStore() {
  const [state, setState] = useState<WorkspaceState>(loadInitialState);
  const [loadingDiscovery, setLoadingDiscovery] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [loadingWeekly, setLoadingWeekly] = useState(false);
  const [loadingChat, setLoadingChat] = useState(false);
  const [errorInfo, setErrorInfo] = useState<ErrorInfo | null>(null);
  const [retryCooldownSeconds, setRetryCooldownSeconds] = useState(0);

  // Synchronous in-flight locks to prevent duplicate rapid-click requests
  const discoveryLockRef = useRef(false);
  const planLockRef = useRef(false);
  const weeklyLockRef = useRef(false);
  const chatLockRef = useRef(false);
  const lastRetryActionRef = useRef<(() => Promise<unknown>) | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues cleanly
    }
  }, [state]);

  useEffect(() => {
    if (retryCooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setRetryCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [retryCooldownSeconds]);

  const clearError = useCallback(() => {
    setErrorInfo(null);
    setRetryCooldownSeconds(0);
    lastRetryActionRef.current = null;
  }, []);

  const recordError = useCallback(
    (err: unknown, fallbackMessage: string, retryFn: (() => Promise<unknown>) | null) => {
      const info = toErrorInfo(err, fallbackMessage, Boolean(retryFn));
      setErrorInfo(info);
      lastRetryActionRef.current = retryFn;
      if (info.retryAfterSeconds && info.retryAfterSeconds > 0) {
        setRetryCooldownSeconds(info.retryAfterSeconds);
      } else {
        setRetryCooldownSeconds(0);
      }
    },
    []
  );

  const saveProfile = useCallback((profile: StudentProfile) => {
    setState((prev) => ({
      ...prev,
      profile,
    }));
  }, []);

  const runCareerDiscovery = useCallback(
    async (profile: StudentProfile, forceRefresh = false): Promise<CareerDiscoveryResult | null> => {
      if (discoveryLockRef.current) return null;
      discoveryLockRef.current = true;
      setErrorInfo(null);
      setRetryCooldownSeconds(0);
      setLoadingDiscovery(true);
      setState((prev) => ({ ...prev, profile }));

      try {
        const result = await discoverCareersApi(profile, forceRefresh);
        setState((prev) => ({
          ...prev,
          profile,
          discovery: result,
        }));
        lastRetryActionRef.current = null;
        return result;
      } catch (err) {
        recordError(err, 'Unable to analyze careers right now.', () =>
          runCareerDiscovery(profile, true)
        );
        return null;
      } finally {
        discoveryLockRef.current = false;
        setLoadingDiscovery(false);
      }
    },
    [recordError]
  );

  const generateFullPlan = useCallback(
    async (
      targetCareer: string,
      profileOverride?: StudentProfile,
      forceRefresh = false
    ): Promise<CareerPlanBundle | null> => {
      if (planLockRef.current) return null;
      const activeProfile = profileOverride ?? state.profile;
      if (!activeProfile) {
        setErrorInfo({
          message: 'Please complete your Student Profile first.',
          canRetry: false,
        });
        return null;
      }

      planLockRef.current = true;
      setErrorInfo(null);
      setRetryCooldownSeconds(0);
      setLoadingPlan(true);

      try {
        const bundle = await generateCareerPlanApi(activeProfile, targetCareer, forceRefresh);
        setState((prev) => ({
          ...prev,
          profile: activeProfile,
          targetCareer: bundle.targetCareer,
          plan: bundle,
          tasks: buildTasksFromPlan(bundle, prev.tasks),
        }));
        lastRetryActionRef.current = null;
        return bundle;
      } catch (err) {
        recordError(err, 'Unable to generate your career plan.', () =>
          generateFullPlan(targetCareer, activeProfile, true)
        );
        return null;
      } finally {
        planLockRef.current = false;
        setLoadingPlan(false);
      }
    },
    [recordError, state.profile]
  );

  const regenerateWeeklyPlan = useCallback(
    async (focusTopic?: string, forceRefresh = false) => {
      if (weeklyLockRef.current) return;
      if (!state.profile) {
        setErrorInfo({
          message: 'Please save your Student Profile first.',
          canRetry: false,
        });
        return;
      }
      const target = state.targetCareer || state.profile.careerGoals;
      weeklyLockRef.current = true;
      setErrorInfo(null);
      setRetryCooldownSeconds(0);
      setLoadingWeekly(true);

      try {
        const { weeklyPlan } = await regenerateWeeklyPlanApi(
          state.profile,
          target,
          focusTopic,
          forceRefresh
        );
        setState((prev) => {
          if (!prev.plan) {
            const newPlan: CareerPlanBundle = {
              targetCareer: target,
              roadmap: [],
              skills: [],
              resources: [],
              projects: [],
              weeklyPlan,
              generatedAt: new Date().toISOString(),
            };
            return {
              ...prev,
              targetCareer: target,
              plan: newPlan,
              tasks: buildTasksFromPlan(newPlan, prev.tasks),
            };
          }
          const updatedPlan: CareerPlanBundle = {
            ...prev.plan,
            weeklyPlan,
          };
          const nonWeeklyTasks = prev.tasks.filter((t) => t.source !== 'Weekly Plan');
          const refreshedWeeklyTasks: TrackerTask[] = weeklyPlan.map((day) => ({
            id: `weekly-${day.day.toLowerCase()}`,
            title: `${day.day}: ${day.focusTask}`,
            source: 'Weekly Plan',
            category: day.theme,
            completed: false,
            estimatedMinutes: day.durationMinutes || 60,
            dayTag: day.day,
          }));
          return {
            ...prev,
            plan: updatedPlan,
            tasks: [...refreshedWeeklyTasks, ...nonWeeklyTasks],
          };
        });
        lastRetryActionRef.current = null;
      } catch (err) {
        recordError(err, 'Unable to refresh weekly action plan.', () =>
          regenerateWeeklyPlan(focusTopic, true)
        );
      } finally {
        weeklyLockRef.current = false;
        setLoadingWeekly(false);
      }
    },
    [recordError, state.profile, state.targetCareer]
  );

  const toggleTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => {
        if (task.id !== taskId) return task;
        const nextCompleted = !task.completed;
        return {
          ...task,
          completed: nextCompleted,
          completedAt: nextCompleted ? getTodayIsoDate() : undefined,
        };
      }),
    }));
  }, []);

  const addCustomTask = useCallback(
    (title: string, category: string, estimatedMinutes: number) => {
      const cleanTitle = title.trim();
      if (!cleanTitle) return;
      const newTask: TrackerTask = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: cleanTitle,
        source: 'Custom',
        category: category.trim() || 'Self Study',
        completed: false,
        estimatedMinutes: Math.max(15, Math.min(480, estimatedMinutes || 45)),
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
    },
    []
  );

  const addProjectToTracker = useCallback((project: ProjectSuggestion) => {
    setState((prev) => {
      const existingIds = new Set(prev.tasks.map((t) => t.id));
      const newTasks: TrackerTask[] = project.steps
        .map((step, idx) => ({
          id: `proj-${project.id}-step-${idx + 1}`,
          title: `${project.title}: ${step}`,
          source: 'Project' as const,
          category: `${project.level} Project`,
          completed: false,
          estimatedMinutes: 90,
        }))
        .filter((t) => !existingIds.has(t.id));

      if (newTasks.length === 0) return prev;
      return {
        ...prev,
        tasks: [...newTasks, ...prev.tasks],
      };
    });
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const setSkillStatus = useCallback((skillId: string, status: SkillStatus) => {
    setState((prev) => ({
      ...prev,
      skillStatuses: {
        ...prev.skillStatuses,
        [skillId]: status,
      },
    }));
  }, []);

  const executeChatSend = useCallback(
    async (
      clean: string,
      historySnapshot: { role: 'user' | 'assistant'; content: string }[],
      appendUserMessage: boolean
    ) => {
      if (chatLockRef.current) return;
      chatLockRef.current = true;
      setErrorInfo(null);
      setRetryCooldownSeconds(0);

      if (appendUserMessage) {
        const userMsg: ChatMessage = {
          id: `msg-${Date.now()}-u`,
          role: 'user',
          content: clean,
          timestamp: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, userMsg],
        }));
      }

      setLoadingChat(true);

      try {
        const { reply } = await sendAssistantChatApi({
          message: clean,
          history: historySnapshot,
          profile: state.profile,
          targetCareer: state.targetCareer,
        });

        const assistantMsg: ChatMessage = {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          content: reply,
          timestamp: new Date().toISOString(),
        };

        setState((prev) => ({
          ...prev,
          chatMessages: [...prev.chatMessages, assistantMsg],
        }));
        lastRetryActionRef.current = null;
      } catch (err) {
        recordError(err, 'Unable to reach AI Career Assistant.', () =>
          executeChatSend(clean, historySnapshot, false)
        );
      } finally {
        chatLockRef.current = false;
        setLoadingChat(false);
      }
    },
    [recordError, state.profile, state.targetCareer]
  );

  const sendChatMessage = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || chatLockRef.current) return;

      const historySnapshot = state.chatMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      await executeChatSend(clean, historySnapshot, true);
    },
    [executeChatSend, state.chatMessages]
  );

  const retryLastAction = useCallback(async () => {
    if (
      retryCooldownSeconds > 0 ||
      discoveryLockRef.current ||
      planLockRef.current ||
      weeklyLockRef.current ||
      chatLockRef.current
    ) {
      return;
    }
    const fn = lastRetryActionRef.current;
    if (fn) {
      await fn();
    }
  }, [retryCooldownSeconds]);

  const clearChat = useCallback(() => {
    setState((prev) => ({
      ...prev,
      chatMessages: [],
    }));
  }, []);

  const resetWorkspace = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
    setErrorInfo(null);
    setRetryCooldownSeconds(0);
    lastRetryActionRef.current = null;
  }, []);

  return {
    ...state,
    loadingDiscovery,
    loadingPlan,
    loadingWeekly,
    loadingChat,
    errorMessage: errorInfo?.message ?? null,
    errorInfo,
    retryCooldownSeconds,
    clearError,
    retryLastAction,
    saveProfile,
    runCareerDiscovery,
    generateFullPlan,
    regenerateWeeklyPlan,
    toggleTask,
    addCustomTask,
    addProjectToTracker,
    deleteTask,
    setSkillStatus,
    sendChatMessage,
    clearChat,
    resetWorkspace,
  };
}
