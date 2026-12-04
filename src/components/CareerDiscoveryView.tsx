import React, { useState } from 'react';
import { ArrowRight, Check, Compass, RefreshCw, Sparkles } from 'lucide-react';
import type { CareerDiscoveryResult, NavSection, StudentProfile } from '../types';

interface CareerDiscoveryViewProps {
  profile: StudentProfile | null;
  discovery: CareerDiscoveryResult | null;
  targetCareer: string | null;
  loadingDiscovery: boolean;
  loadingPlan: boolean;
  onRunDiscovery: (profile: StudentProfile) => Promise<void>;
  onSelectCareer: (careerTitle: string) => Promise<boolean>;
  onNavigate: (section: NavSection) => void;
}

export function CareerDiscoveryView({
  profile,
  discovery,
  targetCareer,
  loadingDiscovery,
  loadingPlan,
  onRunDiscovery,
  onSelectCareer,
  onNavigate,
}: CareerDiscoveryViewProps) {
  const [selectingTitle, setSelectingTitle] = useState<string | null>(null);
  const [customCareer, setCustomCareer] = useState('');
  const [customError, setCustomError] = useState('');

  if (!profile) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto mt-6">
        <Compass className="w-10 h-10 text-blue-600 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Complete Your Student Profile First</h1>
        <p className="mt-2 text-sm text-slate-600">
          Add your degree, branch, year, and interests so Gemini AI can recommend three tailored career paths.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
        >
          Go to Student Profile
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  async function handleChooseCareer(title: string) {
    setSelectingTitle(title);
    try {
      const ok = await onSelectCareer(title);
      if (ok) {
        onNavigate('roadmap');
      }
    } finally {
      setSelectingTitle(null);
    }
  }

  async function handleCustomCareerSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (customCareer.trim().length < 3) {
      setCustomError('Enter a career title (at least 3 characters).');
      return;
    }
    setCustomError('');
    await handleChooseCareer(customCareer.trim());
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Career Discovery</h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Based on {profile.name}&apos;s interests ({profile.interests.join(', ')}) and {profile.branch} background, here are three careers worth exploring.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onRunDiscovery(profile)}
          disabled={loadingDiscovery || loadingPlan}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingDiscovery ? 'animate-spin' : ''}`} />
          {loadingDiscovery
            ? 'Analyzing Interests...'
            : discovery
              ? 'Re-analyze Profile'
              : 'Discover 3 Careers'}
        </button>
      </div>

      {loadingDiscovery && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse"
            >
              <div className="h-4 w-24 bg-slate-200 rounded" />
              <div className="h-6 w-3/4 bg-slate-200 rounded" />
              <div className="h-16 w-full bg-slate-100 rounded" />
              <div className="h-24 w-full bg-slate-100 rounded" />
              <div className="h-10 w-full bg-slate-200 rounded-lg" />
            </div>
          ))}
        </div>
      )}

      {!loadingDiscovery && !discovery && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Sparkles className="w-9 h-9 text-blue-600 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900">Ready to Analyze Your Interests</h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-lg mx-auto">
            Click below to let Gemini AI compare your college major, interests, and goals and propose 3 well-matched career options with clear explanations.
          </p>
          <button
            type="button"
            onClick={() => onRunDiscovery(profile)}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Analyze & Recommend 3 Careers
          </button>
        </div>
      )}

      {!loadingDiscovery && discovery && (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-blue-700 mb-1">Advisor Summary</p>
            <p className="text-sm text-slate-700 leading-relaxed">{discovery.summary}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
            {discovery.recommendations.map((career, idx) => {
              const isSelected =
                targetCareer?.toLowerCase() === career.title.toLowerCase();
              const isBuildingThis = loadingPlan && selectingTitle === career.title;

              return (
                <article
                  key={career.id}
                  className={`bg-white border rounded-xl p-6 flex flex-col justify-between transition-colors ${
                    isSelected ? 'border-blue-600 ring-1 ring-blue-600/20' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-blue-700">
                          0{idx + 1}. Career Match
                        </span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <Check className="w-3.5 h-3.5" />
                            Active Goal
                          </span>
                        )}
                      </div>
                      <h2 className="mt-1.5 text-lg font-bold text-slate-900">{career.title}</h2>
                      <p className="mt-0.5 text-xs text-slate-500">{career.tagline}</p>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <h3 className="text-xs font-semibold text-slate-900">Why It Suits You</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {career.whySuitable}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100">
                      <h3 className="text-xs font-semibold text-slate-900">Day-to-Day Work</h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        {career.dayToDay}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div>
                        <span className="font-semibold text-slate-800">Entry Roles: </span>
                        <span className="text-slate-600">{career.entryRoles.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Key Skills: </span>
                        <span className="text-slate-600">{career.keySkillsNeeded.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-slate-800">Outlook: </span>
                        <span className="text-slate-600">{career.growthOutlook}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={loadingPlan}
                    onClick={() => handleChooseCareer(career.title)}
                    className={`mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                      isSelected
                        ? 'bg-slate-900 text-white hover:bg-slate-800'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isBuildingThis
                      ? 'Building Roadmap & Plan...'
                      : isSelected
                        ? 'Regenerate Plan for Career'
                        : 'Choose Career & Build Plan'}
                    {!isBuildingThis && <ArrowRight className="w-4 h-4" />}
                  </button>
                </article>
              );
            })}
          </div>

          <form
            onSubmit={handleCustomCareerSubmit}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Already have a specific role in mind?
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Enter any target career title to build a customised roadmap, skill list, and projects for it.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:w-auto w-full">
              <div className="flex-1 min-w-[240px]">
                <input
                  type="text"
                  value={customCareer}
                  onChange={(e) => {
                    setCustomCareer(e.target.value);
                    if (customError) setCustomError('');
                  }}
                  placeholder="e.g., Cloud Engineer, Quant Analyst"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
                {customError && <p className="mt-1 text-xs text-red-600">{customError}</p>}
              </div>
              <button
                type="submit"
                disabled={loadingPlan}
                className="px-4 py-2 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {loadingPlan && selectingTitle === customCareer.trim()
                  ? 'Generating...'
                  : 'Build Custom Plan'}
              </button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
