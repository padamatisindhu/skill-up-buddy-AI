import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2 } from 'lucide-react';
import type { TaskSource, TrackerTask } from '../types';

interface ProgressTrackerViewProps {
  tasks: TrackerTask[];
  onToggleTask: (taskId: string) => void;
  onAddCustomTask: (title: string, category: string, estimatedMinutes: number) => void;
  onDeleteTask: (taskId: string) => void;
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function ProgressTrackerView({
  tasks,
  onToggleTask,
  onAddCustomTask,
  onDeleteTask,
}: ProgressTrackerViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [sourceFilter, setSourceFilter] = useState<'All' | TaskSource>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Self Study');
  const [newMinutes, setNewMinutes] = useState(45);
  const [formError, setFormError] = useState('');

  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.completed);
    const pending = tasks.filter((t) => !t.completed);
    const weeklyTasks = tasks.filter((t) => t.source === 'Weekly Plan');
    const weeklyDone = weeklyTasks.filter((t) => t.completed).length;
    const weeklyPct =
      weeklyTasks.length > 0 ? Math.round((weeklyDone / weeklyTasks.length) * 100) : 0;
    const completedMinutes = completed.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);

    return {
      total: tasks.length,
      completedCount: completed.length,
      pendingCount: pending.length,
      weeklyDone,
      weeklyTotal: weeklyTasks.length,
      weeklyPct,
      completedHours: (completedMinutes / 60).toFixed(1),
    };
  }, [tasks]);

  const weeklyBarData = useMemo(() => {
    return WEEKDAYS.map((day) => {
      const task = tasks.find((t) => t.dayTag === day);
      const planned = task?.estimatedMinutes ?? 0;
      const done = task?.completed ? planned : 0;
      return {
        short: day.slice(0, 3),
        day,
        planned,
        done,
        hasTask: Boolean(task),
        completed: Boolean(task?.completed),
      };
    });
  }, [tasks]);

  const maxDayMinutes = Math.max(60, ...weeklyBarData.map((d) => d.planned));

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (statusFilter === 'pending' && task.completed) return false;
      if (statusFilter === 'completed' && !task.completed) return false;
      if (sourceFilter !== 'All' && task.source !== sourceFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q && !task.title.toLowerCase().includes(q) && !task.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tasks, statusFilter, sourceFilter, searchQuery]);

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (newTitle.trim().length < 3) {
      setFormError('Enter a task description (at least 3 characters).');
      return;
    }
    setFormError('');
    onAddCustomTask(newTitle.trim(), newCategory.trim() || 'Self Study', newMinutes);
    setNewTitle('');
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Progress Tracker</h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Track completed tasks, pending milestones, and your weekly learning rhythm in one place.
        </p>
      </div>

      {/* 4-Column Metric Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Completed Tasks</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {stats.completedCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Pending Tasks</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {stats.pendingCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Weekly Plan Progress</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-blue-700 tabular-nums">
            {stats.weeklyPct}%
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Study Hours Logged</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.completedHours}h
          </p>
        </div>
      </div>

      {/* Weekly Visual Progress Chart + Add Custom Task */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Weekly Learning Progress</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Planned vs. completed minutes across Monday–Sunday action blocks.
              </p>
            </div>
            <span className="font-mono text-xs text-slate-600 tabular-nums">
              {stats.weeklyDone}/{stats.weeklyTotal} days
            </span>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
            {weeklyBarData.map((d) => {
              const plannedHeight = d.planned > 0 ? Math.max(18, Math.round((d.planned / maxDayMinutes) * 100)) : 8;
              return (
                <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {d.planned > 0 ? `${d.planned}m` : '—'}
                  </span>
                  <div
                    className="w-full max-w-[36px] bg-slate-100 rounded-md overflow-hidden flex items-end relative"
                    style={{ height: `${plannedHeight}%` }}
                    title={`${d.day}: ${d.completed ? 'Completed' : d.hasTask ? 'Pending' : 'No block'} (${d.planned} min)`}
                  >
                    {d.completed && <div className="w-full h-full bg-emerald-600" />}
                    {!d.completed && d.hasTask && <div className="w-full h-full bg-blue-200" />}
                  </div>
                  <span className="text-xs font-medium text-slate-700">{d.short}</span>
                </div>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleAddTask}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900">Add Custom Study Task</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Log assignments, LeetCode practice, or resume updates alongside your AI plan.
            </p>
          </div>

          <div>
            <label htmlFor="custom-task-title" className="block text-xs font-medium text-slate-700 mb-1">
              Task Title
            </label>
            <input
              id="custom-task-title"
              type="text"
              value={newTitle}
              onChange={(e) => {
                setNewTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g., Solve 3 array problems in Python"
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            {formError && <p className="mt-1 text-xs text-red-600">{formError}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="custom-task-cat" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <input
                id="custom-task-cat"
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Self Study"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="custom-task-mins" className="block text-xs font-medium text-slate-700 mb-1">
                Est. Minutes
              </label>
              <input
                id="custom-task-mins"
                type="number"
                min={15}
                max={480}
                step={15}
                value={newMinutes}
                onChange={(e) => setNewMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Task
          </button>
        </form>
      </div>

      {/* Filters + Task Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['all', 'pending', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'All' | TaskSource)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none"
            >
              <option value="All">All Sources</option>
              <option value="Weekly Plan">Weekly Plan</option>
              <option value="Roadmap">Roadmap</option>
              <option value="Project">Project</option>
              <option value="Custom">Custom</option>
            </select>
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {tasks.length === 0
              ? 'No tasks yet. Generate a career roadmap or add a custom study task above.'
              : 'No tasks match your current filters.'}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredTasks.map((task) => (
              <li
                key={task.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <span
                    className={`mt-0.5 w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      task.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {task.completed && <Check className="w-3 h-3" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      <span>{task.source}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{task.category}</span>
                      {task.completedAt && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono tabular-nums">Done {task.completedAt}</span>
                        </>
                      )}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {task.estimatedMinutes}m
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
