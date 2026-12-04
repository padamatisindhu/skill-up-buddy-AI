import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ExternalLink, Search } from 'lucide-react';
import type {
  CareerPlanBundle,
  NavSection,
  SkillCategory,
  SkillStatus,
  StudentProfile,
} from '../types';

interface SkillDevelopmentViewProps {
  profile: StudentProfile | null;
  plan: CareerPlanBundle | null;
  skillStatuses: Record<string, SkillStatus>;
  loadingPlan: boolean;
  onSetSkillStatus: (skillId: string, status: SkillStatus) => void;
  onNavigate: (section: NavSection) => void;
}

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Programming Language',
  'Technical Skill',
  'Tool & Framework',
  'Core Concept',
];

export function SkillDevelopmentView({
  profile,
  plan,
  skillStatuses,
  loadingPlan,
  onSetSkillStatus,
  onNavigate,
}: SkillDevelopmentViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredSkills = useMemo(() => {
    if (!plan) return [];
    return plan.skills.filter((skill) => {
      const matchesCat = selectedCategory === 'All' || skill.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        skill.name.toLowerCase().includes(q) ||
        skill.reason.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [plan, selectedCategory, searchQuery]);

  if (!profile || !plan) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <BookOpen className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">No Skill Plan Generated Yet</h1>
        <p className="mt-2 text-sm text-slate-600">
          {profile
            ? 'Select a target career in Career Discovery to unlock recommended languages, technical skills, and curated learning resources.'
            : 'Complete your Student Profile first so Skill-Up Buddy can map out what you should learn.'}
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
      <div className="space-y-4">
        <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-medium text-blue-700">Target Path: {plan.targetCareer}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Skill Development &amp; Resources
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Focus on the highest-impact programming languages and technical skills first, and mark your learning status as you progress.
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter skills..."
            className="w-full pl-9 pr-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Skills Grid */}
      {filteredSkills.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
          <p className="text-sm text-slate-600">No skills match your current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSkills.map((skill) => {
            const status = skillStatuses[skill.id] ?? 'not_started';
            return (
              <div
                key={skill.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>{skill.category}</span>
                    <span
                      className={`font-semibold ${
                        skill.priority === 'Essential'
                          ? 'text-blue-700'
                          : skill.priority === 'Recommended'
                            ? 'text-slate-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {skill.priority}
                    </span>
                  </div>
                  <h2 className="mt-1 text-base font-bold text-slate-900">{skill.name}</h2>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{skill.reason}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">How to start: </span>
                    {skill.learningPathTip}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">Progress</span>
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'not_started', label: 'To Learn' },
                        { id: 'learning', label: 'Learning' },
                        { id: 'mastered', label: 'Mastered' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSetSkillStatus(skill.id, opt.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          status === opt.id
                            ? opt.id === 'mastered'
                              ? 'bg-emerald-600 text-white'
                              : opt.id === 'learning'
                                ? 'bg-blue-600 text-white'
                                : 'bg-white text-slate-800 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Curated Learning Resources */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Recommended Learning Resources</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Free and student-friendly courses, official documentation, and interactive platforms.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
          {plan.resources.map((res) => (
            <div
              key={res.id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">{res.provider}</span>
                  <span aria-hidden="true">·</span>
                  <span>{res.format}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-700 font-medium">{res.cost}</span>
                  <span aria-hidden="true">·</span>
                  <span>For {res.forSkill}</span>
                </div>
                <h3 className="text-sm font-semibold text-slate-900">{res.title}</h3>
                <p className="text-sm text-slate-600">{res.description}</p>
              </div>

              <a
                href={res.url}
                target="_blank"
                rel="noopener noreferrer"
                className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Open Resource
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
