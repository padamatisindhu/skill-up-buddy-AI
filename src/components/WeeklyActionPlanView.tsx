import React, { useState } from 'react';
import { ArrowRight, CalendarDays, Check, RefreshCw } from 'lucide-react';
import type { CareerPlanBundle, NavSection, StudentProfile, TrackerTask } from '../types';

interface WeeklyActionPlanViewProps {
  profile: StudentProfile | null;
  plan: CareerPlanBundle | null;
  tasks: TrackerTask[];
  loadingWeekly: boolean;
  loadingPlan: boolean;
  onToggleTask: (taskId: string) => void;
  onRegenerateWeekly: (focusTopic?: string) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function WeeklyActionPlanView({
  profile,
  plan,
  tasks,
  loadingWeekly,
  loadingPlan,
  onToggleTask,
  onRegenerateWeekly,
  onNavigate,
}: WeeklyActionPlanViewProps) {
  const [focusTopic, setFocusTopic] = useState('');

  if (!profile || !plan || plan.weeklyPlan.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <CalendarDays className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Create Your Weekly Action Plan</h1>
        <p className="mt-2 text-sm text-slate-600">
          {profile
            ? 'Select a career goal in Career Discovery to generate a personalised Monday–Sunday study plan.'
            : 'Save your Student Profile first so we can calibrate a schedule to your weekly hours.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate(profile ? 'discovery' : 'profile')}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          {profile ? 'Go to Career Discovery' : 'Create Profile'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const totalMinutes = plan.weeklyPlan.reduce((sum, d) => sum + (d.durationMinutes || 0), 0);
  const completedMinutes = plan.weeklyPlan.reduce((sum, d) => {
    const taskId = `weekly-${d.day.toLowerCase()}`;
    return sum + (taskMap.get(taskId)?.completed ? d.durationMinutes || 0 : 0);
  }, 0);
  const completedDays = plan.weeklyPlan.filter(
    (d) => taskMap.get(`weekly-${d.day.toLowerCase()}`)?.completed
  ).length;

  async function handleRefresh(e: React.FormEvent) {
    e.preventDefault();
    await onRegenerateWeekly(focusTopic.trim() || undefined);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-700">Target Path: {plan.targetCareer}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Weekly Action Plan
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            A balanced Monday–Sunday schedule sized to your {profile.weeklyHours} hrs/week availability.
          </p>
        </div>

        <div className="flex items-center gap-6 text-sm">
          <div>
            <p className="text-xs text-slate-500">Days Done</p>
            <p className="font-mono font-semibold text-slate-900 tabular-nums">
              {completedDays} / {plan.weeklyPlan.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Study Hours</p>
            <p className="font-mono font-semibold text-blue-700 tabular-nums">
              {(completedMinutes / 60).toFixed(1)} / {(totalMinutes / 60).toFixed(1)}h
            </p>
          </div>
        </div>
      </div>

      {/* Refresh / Customize Focus Form */}
      <form
        onSubmit={handleRefresh}
        className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <input
          type="text"
          value={focusTopic}
          onChange={(e) => setFocusTopic(e.target.value)}
          maxLength={120}
          placeholder="Optional focus for a new week (e.g., SQL practice, React portfolio, DSA basics)"
          className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
        />
        <button
          type="submit"
          disabled={loadingWeekly || loadingPlan}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loadingWeekly ? 'animate-spin' : ''}`} />
          {loadingWeekly ? 'Updating Week...' : 'Generate Fresh Week'}
        </button>
      </form>

      {/* 7-Day Table / List */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
        {plan.weeklyPlan.map((dayItem) => {
          const taskId = `weekly-${dayItem.day.toLowerCase()}`;
          const isCompleted = taskMap.get(taskId)?.completed ?? false;

          return (
            <div
              key={dayItem.day}
              className={`p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                isCompleted ? 'bg-slate-50/70' : 'hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => onToggleTask(taskId)}
                  aria-label={`Mark ${dayItem.day} plan complete`}
                  className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isCompleted
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'border-slate-300 bg-white hover:border-blue-600'
                  }`}
                >
                  {isCompleted && <Check className="w-3.5 h-3.5" />}
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-900">{dayItem.day}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-blue-700 font-medium">{dayItem.theme}</span>
                  </div>
                  <p
                    className={`text-sm font-medium ${
                      isCompleted ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {dayItem.focusTask}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-medium text-slate-700">Tip: </span>
                    {dayItem.resourceTip}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 pl-8 md:pl-0 shrink-0">
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {dayItem.durationMinutes} min
                </span>
                <span
                  className={`text-xs font-medium ${
                    isCompleted ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {isCompleted ? 'Done' : 'Pending'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
