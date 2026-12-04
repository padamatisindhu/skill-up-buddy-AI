import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FolderGit2,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import type {
  CareerDiscoveryResult,
  CareerPlanBundle,
  NavSection,
  SkillStatus,
  StudentProfile,
  TrackerTask,
} from '../types';

interface OverviewViewProps {
  profile: StudentProfile | null;
  discovery: CareerDiscoveryResult | null;
  targetCareer: string | null;
  plan: CareerPlanBundle | null;
  tasks: TrackerTask[];
  skillStatuses: Record<string, SkillStatus>;
  loadingDiscovery: boolean;
  loadingPlan: boolean;
  onNavigate: (section: NavSection) => void;
  onToggleTask: (taskId: string) => void;
  onQuickAskAi: (question: string) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/student_career_workspace_1796286691796.jpg';

export function OverviewView({
  profile,
  discovery,
  targetCareer,
  plan,
  tasks,
  skillStatuses,
  loadingDiscovery,
  loadingPlan,
  onNavigate,
  onToggleTask,
  onQuickAskAi,
}: OverviewViewProps) {
  const [imgError, setImgError] = useState(false);
  const [quickPrompt, setQuickPrompt] = useState('');

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const learningOrMasteredCount = Object.values(skillStatuses).filter(
    (s) => s === 'learning' || s === 'mastered'
  ).length;

  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 5);

  function handleQuickQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    onQuickAskAi(quickPrompt.trim());
    setQuickPrompt('');
  }

  if (!profile) {
    return (
      <div className="space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-center">
            <p className="text-xs font-medium text-blue-700 tracking-wide">
              AI Career Companion for College Students
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              Turn career confusion into a clear weekly skill plan.
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              Share your branch, year, and interests. Skill-Up Buddy analyses your profile with Gemini AI to recommend 3 suitable careers, a 6-month roadmap, portfolio projects, and a realistic weekly schedule.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Create Student Profile
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-slate-500" />
                Ask AI Career Assistant
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 min-h-[240px] bg-slate-100 border-t lg:border-t-0 lg:border-l border-slate-200">
            {!imgError ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Student study desk with laptop and career pathway notebook"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-blue-50">
                <Compass className="w-10 h-10 text-blue-600 mb-3" />
                <p className="text-sm font-semibold text-slate-800">Personalised Career Workspace</p>
                <p className="text-xs text-slate-500 mt-1">Profile · Discovery · Roadmap · Projects</p>
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">01. Profile & Discovery</p>
            <h2 className="mt-2 text-base font-semibold text-slate-900">Find 3 Matching Careers</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Input your degree, branch, and interests. Gemini explains why each career suits your strengths and what entry roles look like.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">02. Roadmap & Skills</p>
            <h2 className="mt-2 text-base font-semibold text-slate-900">Step-by-Step Monthly Goals</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Get a structured 6-month roadmap, essential programming languages, free learning resources, and leveled portfolio projects.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">03. Weekly Execution</p>
            <h2 className="mt-2 text-base font-semibold text-slate-900">Track Tasks & Ask Anytime</h2>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              Follow a 7-day plan tailored to your free hours, check off milestones, and ask the AI Career Assistant about internships or coding.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{profile.education}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.branch}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.year}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {profile.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {targetCareer ? (
              <>
                Current target career:{' '}
                <span className="font-semibold text-slate-900">{targetCareer}</span>
              </>
            ) : discovery ? (
              'Your career recommendations are ready. Choose one path in Career Discovery to generate your full roadmap.'
            ) : (
              'Run Career Discovery to get 3 tailored career recommendations based on your interests.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {!discovery ? (
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              disabled={loadingDiscovery}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              Discover 3 Careers
            </button>
          ) : !plan ? (
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              disabled={loadingPlan}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-4 h-4" />
              Pick Target Career
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('weekly-plan')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Open Weekly Plan
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            Edit Profile
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Tasks Completed</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {completedTasks}
            <span className="text-sm font-normal text-slate-400"> / {totalTasks}</span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Overall Progress</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
            {progressPct}%
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Skills in Focus</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {learningOrMasteredCount}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {plan?.skills.length ?? profile.skills.length}
            </span>
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Weekly Study Budget</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {profile.weeklyHours}
            <span className="text-sm font-normal text-slate-400"> hrs/wk</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Next Pending Tasks */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Next Up in Your Plan</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Check off tasks as you finish them to update your progress tracker.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer whitespace-nowrap"
            >
              View All Tasks
            </button>
          </div>

          {pendingTasks.length > 0 ? (
            <ul className="divide-y divide-slate-100 mt-2">
              {pendingTasks.map((task) => (
                <li key={task.id} className="py-3.5 flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    aria-label={`Mark ${task.title} as complete`}
                    className="mt-0.5 w-5 h-5 rounded border border-slate-300 hover:border-blue-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    {task.completed && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900">{task.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span>{task.source}</span>
                      <span aria-hidden="true">·</span>
                      <span>{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{task.estimatedMinutes} min</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-600">
                {totalTasks > 0
                  ? 'All current tasks are completed! Generate a fresh weekly plan or add custom study tasks.'
                  : 'No roadmap tasks generated yet. Discover careers and pick a target career to populate your action checklist.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate(totalTasks > 0 ? 'weekly-plan' : 'discovery')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
              >
                {totalTasks > 0 ? 'Refresh Weekly Plan' : 'Go to Career Discovery'}
              </button>
            </div>
          )}
        </div>

        {/* Right: Quick Shortcuts & Ask AI */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-semibold text-slate-900">Quick Ask AI Career Assistant</h2>
            <p className="text-xs text-slate-500 mt-1">
              Ask about internships, programming languages, resumes, or how to start a project.
            </p>
            <form onSubmit={handleQuickQuestion} className="mt-4 space-y-3">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                placeholder="e.g., How do I prepare for a summer internship?"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Ask Gemini Assistant
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Explore Modules</h2>
            <div className="divide-y divide-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="w-full py-3 flex items-center justify-between text-left hover:text-blue-700 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <BookOpen className="w-4 h-4 text-slate-400" />
                  Skill Development & Resources
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="w-full py-3 flex items-center justify-between text-left hover:text-blue-700 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <FolderGit2 className="w-4 h-4 text-slate-400" />
                  Beginner to Advanced Projects
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="w-full py-3 flex items-center justify-between text-left hover:text-blue-700 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium">
                  <Compass className="w-4 h-4 text-slate-400" />
                  Monthly Career Roadmap
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
