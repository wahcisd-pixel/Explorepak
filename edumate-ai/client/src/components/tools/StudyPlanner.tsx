import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { StudyPlanRecord } from '../../types';
import { useToast } from '../ToastContainer';

function getDefaultExamDate(): string {
  const date = new Date();
  date.setDate(date.getDate() + 10);
  return date.toISOString().slice(0, 10);
}

const SESSION_BADGE: Record<string, string> = {
  Study: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  Revision: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  Practice: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  Break: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
};

const PRIORITY_BADGE: Record<string, string> = {
  High: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  Medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  Low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export function StudyPlanner() {
  const { notify } = useToast();
  const [subject, setSubject] = useState('');
  const [topics, setTopics] = useState('');
  const [examDate, setExamDate] = useState(getDefaultExamDate);
  const [availability, setAvailability] = useState('2 hours every evening + 4 hours on weekends');
  const [goals, setGoals] = useState('Understand core concepts thoroughly and score 90%+ on practice tests');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plans, setPlans] = useState<StudyPlanRecord[]>([]);
  const [activePlan, setActivePlan] = useState<StudyPlanRecord | null>(null);

  useEffect(() => {
    api
      .getPlans()
      .then((res) => {
        setPlans(res.plans);
        if (res.plans.length > 0) setActivePlan(res.plans[0]);
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !topics.trim() || !examDate.trim() || !availability.trim()) {
      notify('Please fill out subject, topics, exam date, and availability.', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const created = await api.generateStudyPlan({
        subject: subject.trim(),
        topics: topics.trim(),
        examDate: examDate.trim(),
        availability: availability.trim(),
        goals: goals.trim(),
      });
      setActivePlan(created);
      setPlans((prev) => [created, ...prev]);
      notify('Study schedule created & saved!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate study plan.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTask = async (taskId: string, nextCompleted: boolean) => {
    if (!activePlan) return;

    // Optimistic update
    const updatedSessions = activePlan.plan.sessions.map((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, completed: nextCompleted } : t)),
    }));
    const optimistic: StudyPlanRecord = {
      ...activePlan,
      plan: { ...activePlan.plan, sessions: updatedSessions },
    };
    setActivePlan(optimistic);
    setPlans((prev) => prev.map((p) => (p.id === optimistic.id ? optimistic : p)));

    try {
      await api.togglePlanTask(activePlan.id, taskId, nextCompleted);
    } catch {
      notify('Could not save task status.', 'error');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      await api.deletePlan(planId);
      const remaining = plans.filter((p) => p.id !== planId);
      setPlans(remaining);
      if (activePlan?.id === planId) {
        setActivePlan(remaining[0] || null);
      }
      notify('Study plan deleted', 'info');
    } catch {
      notify('Failed to delete plan', 'error');
    }
  };

  const totalTasks = activePlan
    ? activePlan.plan.sessions.reduce((acc, s) => acc + s.tasks.length, 0)
    : 0;
  const completedTasks = activePlan
    ? activePlan.plan.sessions.reduce(
        (acc, s) => acc + s.tasks.filter((t) => t.completed).length,
        0
      )
    : 0;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Form + Saved Plans */}
      <div className="lg:col-span-4 space-y-5">
        <form
          onSubmit={handleGenerate}
          className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-base">AI Study Planner</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Realistic study, revision & break schedule
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Organic Chemistry, Operating Systems"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Topics to Cover
            </label>
            <textarea
              rows={3}
              value={topics}
              onChange={(e) => setTopics(e.target.value)}
              placeholder="e.g., Process scheduling, Deadlocks, Virtual memory, File systems"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Exam / Target Date
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Study Availability
              </label>
              <input
                type="text"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="2 hrs/day"
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Learning Goals
            </label>
            <input
              type="text"
              value={goals}
              onChange={(e) => setGoals(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Building Schedule...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Study Plan</span>
              </>
            )}
          </button>
        </form>

        {plans.length > 0 && (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 shadow-sm">
            <h3 className="font-display font-bold text-xs uppercase tracking-wider text-slate-500">
              Saved Study Plans
            </h3>
            <div className="space-y-2">
              {plans.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePlan(p)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActivePlan(p);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 cursor-pointer transition-colors ${
                    activePlan?.id === p.id
                      ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/50'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-violet-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{p.subject}</div>
                    <div className="text-[11px] text-slate-400">Exam: {p.examDate}</div>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete study plan"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePlan(p.id);
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Plan Calendar & Checklist */}
      <div className="lg:col-span-8 space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-16 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin mx-auto" />
            <div className="text-sm font-semibold">
              Designing your personalized study calendar...
            </div>
          </div>
        ) : activePlan ? (
          <div className="space-y-5">
            {/* Overview & Progress */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    {activePlan.subject} • Exam {activePlan.examDate}
                  </span>
                  <h3 className="font-display text-xl font-bold mt-0.5">
                    {activePlan.plan.planTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    {activePlan.plan.overview}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-lg font-extrabold text-violet-600 dark:text-violet-400">
                    {completionPct}%
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {completedTasks}/{totalTasks} tasks done
                  </div>
                </div>
              </div>

              <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>

              {activePlan.plan.priorities.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Topic Priorities
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {activePlan.plan.priorities.map((pr, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{pr.topic}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              PRIORITY_BADGE[pr.priority] || PRIORITY_BADGE.Medium
                            }`}
                          >
                            {pr.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {pr.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Session Calendar Cards */}
            <div className="grid sm:grid-cols-2 gap-4">
              {activePlan.plan.sessions.map((session) => (
                <div
                  key={session.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {session.dayLabel} • {session.dateLabel}
                      </div>
                      <h4 className="font-display font-bold text-sm mt-0.5">
                        {session.focusTopic}
                      </h4>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        SESSION_BADGE[session.sessionType] || SESSION_BADGE.Study
                      }`}
                    >
                      {session.sessionType}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {session.durationMinutes} min
                    </span>
                    <span>•</span>
                    <span
                      className={`px-2 py-0.2 rounded-full font-semibold ${
                        PRIORITY_BADGE[session.priority] || PRIORITY_BADGE.Medium
                      }`}
                    >
                      {session.priority} Priority
                    </span>
                  </div>

                  <ul className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {session.tasks.map((task) => (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() => handleToggleTask(task.id, !task.completed)}
                          className="w-full text-left flex items-start gap-2.5 text-xs group cursor-pointer"
                        >
                          {task.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-violet-500 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={`leading-relaxed ${
                              task.completed
                                ? 'line-through text-slate-400'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {task.title}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-14 text-center space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <CalendarDays className="w-6 h-6" />
            </span>
            <h3 className="font-display font-bold text-base">
              Build Your Personalized Exam Roadmap
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Enter your subject, exam date, topics, and daily study time. EduMate AI will create
              an interactive study calendar with prioritized sessions and breaks.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
