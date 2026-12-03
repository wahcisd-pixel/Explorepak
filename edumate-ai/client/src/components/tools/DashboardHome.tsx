import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  FileText,
  Lightbulb,
  MessageSquare,
  PenTool,
  Send,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { ActivityItem, ToolId } from '../../types';

interface DashboardHomeProps {
  studentName: string;
  onNavigateTool: (tool: ToolId) => void;
  onQuickAskTutor: (prompt: string) => void;
}

const QUICK_ACTIONS: Array<{
  title: string;
  subtitle: string;
  tool: ToolId;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  {
    title: 'Solve Homework',
    subtitle: 'Step-by-step help or upload a worksheet',
    tool: 'homework',
    icon: BookOpen,
    color: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  {
    title: 'Summarize Notes',
    subtitle: 'Condense lectures into exam revision sheets',
    tool: 'summarizer',
    icon: FileText,
    color: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300',
  },
  {
    title: 'Generate Quiz',
    subtitle: 'Test yourself with instant MCQ feedback',
    tool: 'quiz',
    icon: ClipboardCheck,
    color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  {
    title: 'Build Study Plan',
    subtitle: 'Daily schedule tailored to your exam date',
    tool: 'planner',
    icon: CalendarDays,
    color: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/70 dark:text-fuchsia-300',
  },
];

const POPULAR_TOOLS: Array<{
  id: ToolId;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'tutor',
    name: 'AI Tutor',
    description: 'Interactive Q&A adapted to your subject & level',
    icon: MessageSquare,
  },
  {
    id: 'explain',
    name: 'Explain a Topic',
    description: 'Beginner, Intermediate & Advanced breakdowns',
    icon: Lightbulb,
  },
  {
    id: 'writing',
    name: 'Writing Assistant',
    description: 'Grammar, clarity, outlines & essay brainstorming',
    icon: PenTool,
  },
  {
    id: 'homework',
    name: 'Homework Helper',
    description: 'Analyze problems, text & uploaded files',
    icon: BookOpen,
  },
  {
    id: 'summarizer',
    name: 'Notes Summarizer',
    description: 'Extract definitions, key points & headings',
    icon: FileText,
  },
  {
    id: 'quiz',
    name: 'Quiz Generator',
    description: 'Interactive quizzes with score & explanations',
    icon: ClipboardCheck,
  },
];

const SAMPLE_PROMPTS = [
  'Explain Newton’s Second Law with a simple everyday example',
  'How do Big-O time complexities compare for sorting algorithms?',
  'Walk me through solving quadratic equations step by step',
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function DashboardHome({
  studentName,
  onNavigateTool,
  onQuickAskTutor,
}: DashboardHomeProps) {
  const [question, setQuestion] = useState('');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .getActivities()
      .then((res) => {
        if (active) setActivities(res.activities.slice(0, 6));
      })
      .catch(() => {
        // non-blocking
      })
      .finally(() => {
        if (active) setLoadingActivity(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    onQuickAskTutor(trimmed);
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Large Ask Box */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-white via-violet-50/50 to-purple-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 p-6 sm:p-8 shadow-sm">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100/90 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>EduMate AI Study Studio</span>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Welcome back{studentName ? `, ${studentName}` : ''}! Ready to learn smarter?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            Hi! I’m EduMate AI, your personal study assistant. Ask any question below, break down
            a tough assignment, summarize your notes, or generate a practice quiz.
          </p>
        </div>

        <form onSubmit={handleAskSubmit} className="mt-6">
          <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-2.5 shadow-md shadow-violet-900/5 focus-within:ring-2 focus-within:ring-violet-500">
            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleAskSubmit(e);
                }
              }}
              placeholder="Ask EduMate AI anything... (e.g., Explain photosynthesis, solve 2x² - 5x + 2 = 0, or compare TCP vs UDP)"
              className="flex-1 resize-none bg-transparent px-3 py-2 text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={!question.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-45 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ask AI Tutor</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Try:</span>
            {SAMPLE_PROMPTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => onQuickAskTutor(sample)}
                className="text-xs px-3 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:border-violet-300 dark:hover:border-violet-700 text-slate-600 dark:text-slate-300 hover:text-violet-700 dark:hover:text-violet-300 transition-colors cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* Quick Action Cards */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-bold">Quick Actions</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.tool}
                type="button"
                onClick={() => onNavigateTool(action.tool)}
                className="group text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 hover:border-violet-300 dark:hover:border-violet-700 hover:shadow-md transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`w-10 h-10 rounded-xl inline-flex items-center justify-center ${action.color}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-violet-600 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div className="font-display font-bold text-sm sm:text-base">{action.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {action.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Learning Tools & Recent Activity */}
      <div className="grid lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 space-y-3">
          <h3 className="font-display text-lg font-bold">Popular Learning Tools</h3>
          <div className="grid sm:grid-cols-2 gap-3.5">
            {POPULAR_TOOLS.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onNavigateTool(tool.id)}
                  className="flex items-start gap-3.5 text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-violet-300 dark:hover:border-violet-700 hover:shadow-sm transition-all cursor-pointer"
                >
                  <span className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{tool.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {tool.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold">Recent Activities</h3>
            <span className="text-xs text-slate-400">Synced locally</span>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            {loadingActivity ? (
              <div className="py-8 text-center text-sm text-slate-400">Loading activity...</div>
            ) : activities.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Clock className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  No recent study activity yet
                </p>
                <p className="text-xs text-slate-400">
                  Ask a question, summarize notes, or generate a quiz to see your history here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {activities.map((item) => (
                  <li key={item.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 text-[11px] font-semibold">
                        {item.tool}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-100 mt-1 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.summary}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
