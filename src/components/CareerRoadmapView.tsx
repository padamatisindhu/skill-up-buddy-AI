import React from 'react';
import { ArrowRight, Check, Compass, RefreshCw } from 'lucide-react';
import type { CareerPlanBundle, NavSection, StudentProfile, TrackerTask } from '../types';

interface CareerRoadmapViewProps {
  profile: StudentProfile | null;
  targetCareer: string | null;
  plan: CareerPlanBundle | null;
  tasks: TrackerTask[];
  loadingPlan: boolean;
  onRegeneratePlan: (career: string) => Promise<void>;
  onToggleTask: (taskId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function CareerRoadmapView({
  profile,
  targetCareer,
  plan,
  tasks,
  loadingPlan,
  onRegeneratePlan,
  onToggleTask,
  onNavigate,
}: CareerRoadmapViewProps) {
  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <Compass className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Start With Your Student Profile</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your personalised monthly roadmap is built from your major, year, and career goal.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          Create Profile
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (loadingPlan) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 bg-slate-200 rounded animate-pulse" />
        {[1, 2, 3].map((idx) => (
          <div key={idx} className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
            <div className="h-4 w-32 bg-slate-200 rounded" />
            <div className="h-5 w-1/2 bg-slate-200 rounded" />
            <div className="h-16 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  if (!plan || plan.roadmap.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <Compass className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Generate Your Career Roadmap</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pick one of your recommended paths in Career Discovery or generate a roadmap directly from your profile career goal.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('discovery')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            Go to Career Discovery
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRegeneratePlan(targetCareer || profile.careerGoals)}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Build From My Goal
          </button>
        </div>
      </div>
    );
  }

  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-700">
            Target Path: {plan.targetCareer}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Personalised Career Roadmap
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Step-by-step monthly learning goals designed around your {profile.weeklyHours} hrs/week pace. Check off milestones to sync directly with your Progress Tracker.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRegeneratePlan(plan.targetCareer)}
          disabled={loadingPlan}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Regenerate Roadmap
        </button>
      </div>

      <div className="space-y-4">
        {plan.roadmap.map((month) => {
          const milestoneTasks = month.milestones.map((ms) => {
            const taskId = `roadmap-m${month.month}-${ms.id}`;
            return {
              ms,
              taskId,
              completed: taskMap.get(taskId)?.completed ?? false,
            };
          });
          const doneCount = milestoneTasks.filter((m) => m.completed).length;

          return (
            <section
              key={month.month}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-blue-700">
                      Month 0{month.month}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{month.focusArea}</span>
                  </div>
                  <h2 className="mt-1 text-lg font-semibold text-slate-900">{month.title}</h2>
                </div>
                <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
                  {doneCount} / {milestoneTasks.length} completed
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">Monthly Objective</h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">{month.objective}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100">
                    <h3 className="text-xs font-semibold text-slate-900">End-of-Month Deliverable</h3>
                    <p className="mt-1 text-sm text-slate-700">{month.deliverable}</p>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Action Milestones</h3>
                  <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                    {milestoneTasks.map(({ ms, taskId, completed }) => (
                      <li
                        key={taskId}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTask(taskId)}
                          className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <span
                            className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              completed
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {completed && <Check className="w-3 h-3" />}
                          </span>
                          <span
                            className={`text-sm ${
                              completed ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {ms.title}
                          </span>
                        </button>
                        <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                          ~{ms.estimatedHours}h
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
