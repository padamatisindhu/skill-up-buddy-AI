import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, FolderGit2, Plus } from 'lucide-react';
import type {
  CareerPlanBundle,
  NavSection,
  ProjectLevel,
  ProjectSuggestion,
  StudentProfile,
  TrackerTask,
} from '../types';

interface ProjectSuggestionsViewProps {
  profile: StudentProfile | null;
  plan: CareerPlanBundle | null;
  tasks: TrackerTask[];
  loadingPlan: boolean;
  onAddProjectToTracker: (project: ProjectSuggestion) => void;
  onNavigate: (section: NavSection) => void;
}

const LEVELS: ('All' | ProjectLevel)[] = ['All', 'Beginner', 'Intermediate', 'Advanced'];

export function ProjectSuggestionsView({
  profile,
  plan,
  tasks,
  loadingPlan,
  onAddProjectToTracker,
  onNavigate,
}: ProjectSuggestionsViewProps) {
  const [selectedLevel, setSelectedLevel] = useState<'All' | ProjectLevel>('All');

  const filteredProjects = useMemo(() => {
    if (!plan) return [];
    if (selectedLevel === 'All') return plan.projects;
    return plan.projects.filter((p) => p.level === selectedLevel);
  }, [plan, selectedLevel]);

  const existingTaskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  if (!profile || !plan) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <FolderGit2 className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Build Portfolio Projects That Stand Out</h1>
        <p className="mt-2 text-sm text-slate-600">
          {profile
            ? 'Select a career in Career Discovery to unlock Beginner, Intermediate, and Advanced project ideas tailored to your current skills.'
            : 'Complete your Student Profile first to get personalised project ideas.'}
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

  if (loadingPlan) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-700">Target Path: {plan.targetCareer}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Project Suggestions
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Hands-on projects matched to your skill level—from starter builds to internship-ready portfolio capstones.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedLevel === lvl
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-600">No projects found for this difficulty filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredProjects.map((project) => {
            const alreadyAdded = project.steps.some((_, idx) =>
              existingTaskIds.has(`proj-${project.id}-step-${idx + 1}`)
            );

            return (
              <article
                key={project.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span
                        className={`font-semibold ${
                          project.level === 'Beginner'
                            ? 'text-emerald-700'
                            : project.level === 'Intermediate'
                              ? 'text-blue-700'
                              : 'text-slate-900'
                        }`}
                      >
                        {project.level}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{project.estimatedDuration}</span>
                    </div>
                    <h2 className="mt-1.5 text-lg font-bold text-slate-900">{project.title}</h2>
                    <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{project.summary}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-900">Why Recruiters Care</p>
                    <p className="mt-1 text-sm text-slate-600">{project.whyItHelps}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-900">Tech Stack</p>
                    <p className="mt-1 text-xs font-mono text-slate-600">
                      {project.techStack.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 mb-2">Build Steps</p>
                    <ol className="space-y-1.5 text-sm text-slate-600 list-decimal list-inside">
                      {project.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => onAddProjectToTracker(project)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                      alreadyAdded
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {alreadyAdded ? (
                      <>
                        <Check className="w-4 h-4" />
                        Added Steps to Progress Tracker
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        Add Build Steps to Tracker
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
