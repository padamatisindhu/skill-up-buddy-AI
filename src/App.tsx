import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  CheckSquare,
  Compass,
  FolderGit2,
  GraduationCap,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  User,
  X,
} from 'lucide-react';
import { AiAssistantView } from './components/AiAssistantView';
import { CareerDiscoveryView } from './components/CareerDiscoveryView';
import { CareerRoadmapView } from './components/CareerRoadmapView';
import { OverviewView } from './components/OverviewView';
import { ProgressTrackerView } from './components/ProgressTrackerView';
import { ProjectSuggestionsView } from './components/ProjectSuggestionsView';
import { SkillDevelopmentView } from './components/SkillDevelopmentView';
import { StudentProfileView } from './components/StudentProfileView';
import { WeeklyActionPlanView } from './components/WeeklyActionPlanView';
import { useCareerStore } from './hooks/useCareerStore';
import type { NavSection, StudentProfile } from './types';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'Student Profile', icon: User },
  { id: 'discovery', label: 'Career Discovery', icon: Compass },
  { id: 'roadmap', label: 'Career Roadmap', icon: MapIcon },
  { id: 'skills', label: 'Skill Development', icon: BookOpen },
  { id: 'projects', label: 'Project Suggestions', icon: FolderGit2 },
  { id: 'weekly-plan', label: 'Weekly Action Plan', icon: CalendarDays },
  { id: 'progress', label: 'Progress Tracker', icon: CheckSquare },
  { id: 'assistant', label: 'AI Career Assistant', icon: MessageSquare },
];

export default function App() {
  const store = useCareerStore();
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];

  function navigateTo(section: NavSection) {
    setActiveSection(section);
    setMobileMenuOpen(false);
  }

  async function handleSaveAndDiscover(profile: StudentProfile) {
    const res = await store.runCareerDiscovery(profile);
    if (res) {
      navigateTo('discovery');
    }
  }

  async function handleSelectCareer(careerTitle: string): Promise<boolean> {
    const res = await store.generateFullPlan(careerTitle);
    return Boolean(res);
  }

  async function handleQuickAskAi(question: string) {
    navigateTo('assistant');
    await store.sendChatMessage(question);
  }

  const completedCount = store.tasks.filter((t) => t.completed).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap"
            >
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </span>
              <span className="font-display text-base font-bold tracking-tight text-slate-900">
                Skill-Up Buddy
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-1.5 text-slate-500 hover:text-slate-900 lg:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="Primary navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === 'progress' && store.tasks.length > 0 && (
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {completedCount}/{store.tasks.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-3">
          {store.profile ? (
            <div className="text-xs">
              <p className="font-semibold text-slate-900 truncate">{store.profile.name}</p>
              <p className="text-slate-500 truncate">
                {store.profile.branch} · {store.profile.year}
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">No student profile saved yet.</p>
          )}
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Workspace
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-2 text-slate-600 hover:text-slate-900 lg:hidden cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="hidden sm:inline">Workspace</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('assistant')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Ask AI Buddy
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {store.errorInfo && (
            <div
              role="alert"
              className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-sm text-amber-950">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
                <span>{store.errorInfo.message}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {store.errorInfo.canRetry && (
                  <button
                    type="button"
                    onClick={() => void store.retryLastAction()}
                    disabled={
                      store.retryCooldownSeconds > 0 ||
                      store.loadingDiscovery ||
                      store.loadingPlan ||
                      store.loadingWeekly ||
                      store.loadingChat
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${
                        store.loadingDiscovery ||
                        store.loadingPlan ||
                        store.loadingWeekly ||
                        store.loadingChat
                          ? 'animate-spin'
                          : ''
                      }`}
                    />
                    {store.retryCooldownSeconds > 0
                      ? `Retry in ${store.retryCooldownSeconds}s`
                      : store.loadingDiscovery ||
                          store.loadingPlan ||
                          store.loadingWeekly ||
                          store.loadingChat
                        ? 'Retrying...'
                        : 'Retry'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={store.clearError}
                  aria-label="Dismiss error"
                  className="p-1 text-amber-700 hover:text-amber-950 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewView
              profile={store.profile}
              discovery={store.discovery}
              targetCareer={store.targetCareer}
              plan={store.plan}
              tasks={store.tasks}
              skillStatuses={store.skillStatuses}
              loadingDiscovery={store.loadingDiscovery}
              loadingPlan={store.loadingPlan}
              onNavigate={navigateTo}
              onToggleTask={store.toggleTask}
              onQuickAskAi={handleQuickAskAi}
            />
          )}

          {activeSection === 'profile' && (
            <StudentProfileView
              profile={store.profile}
              loadingDiscovery={store.loadingDiscovery}
              onSaveOnly={store.saveProfile}
              onSaveAndDiscover={handleSaveAndDiscover}
            />
          )}

          {activeSection === 'discovery' && (
            <CareerDiscoveryView
              profile={store.profile}
              discovery={store.discovery}
              targetCareer={store.targetCareer}
              loadingDiscovery={store.loadingDiscovery}
              loadingPlan={store.loadingPlan}
              onRunDiscovery={async (prof) => {
                await store.runCareerDiscovery(prof, Boolean(store.discovery));
              }}
              onSelectCareer={handleSelectCareer}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'roadmap' && (
            <CareerRoadmapView
              profile={store.profile}
              targetCareer={store.targetCareer}
              plan={store.plan}
              tasks={store.tasks}
              loadingPlan={store.loadingPlan}
              onRegeneratePlan={async (career) => {
                await store.generateFullPlan(career, undefined, Boolean(store.plan));
              }}
              onToggleTask={store.toggleTask}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'skills' && (
            <SkillDevelopmentView
              profile={store.profile}
              plan={store.plan}
              skillStatuses={store.skillStatuses}
              loadingPlan={store.loadingPlan}
              onSetSkillStatus={store.setSkillStatus}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'projects' && (
            <ProjectSuggestionsView
              profile={store.profile}
              plan={store.plan}
              tasks={store.tasks}
              loadingPlan={store.loadingPlan}
              onAddProjectToTracker={store.addProjectToTracker}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'weekly-plan' && (
            <WeeklyActionPlanView
              profile={store.profile}
              plan={store.plan}
              tasks={store.tasks}
              loadingWeekly={store.loadingWeekly}
              loadingPlan={store.loadingPlan}
              onToggleTask={store.toggleTask}
              onRegenerateWeekly={store.regenerateWeeklyPlan}
              onNavigate={navigateTo}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressTrackerView
              tasks={store.tasks}
              onToggleTask={store.toggleTask}
              onAddCustomTask={store.addCustomTask}
              onDeleteTask={store.deleteTask}
            />
          )}

          {activeSection === 'assistant' && (
            <AiAssistantView
              profile={store.profile}
              targetCareer={store.targetCareer}
              messages={store.chatMessages}
              loadingChat={store.loadingChat}
              onSendMessage={store.sendChatMessage}
              onClearChat={store.clearChat}
            />
          )}
        </main>
      </div>

      {/* Reset Confirmation Modal (no window.confirm) */}
      {confirmResetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Reset Workspace?</h2>
            <p className="text-sm text-slate-600">
              This will clear your saved student profile, career roadmap, progress tasks, and chat history on this device.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  store.resetWorkspace();
                  setConfirmResetOpen(false);
                  navigateTo('overview');
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer"
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
