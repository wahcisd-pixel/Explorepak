import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Lightbulb,
  Menu,
  MessageSquare,
  Moon,
  PenTool,
  Send,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
  X,
  Zap,
} from 'lucide-react';
import type { ToolId } from '../types';
import { Logo } from './Logo';
import { useToast } from './ToastContainer';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onStartLearning: (tool?: ToolId) => void;
}

const FEATURES: Array<{
  id: ToolId;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'tutor',
    title: 'AI Tutor Chat',
    description:
      'Conversational tutoring tailored to your subject and level with step-by-step reasoning and follow-ups.',
    icon: MessageSquare,
    accent: 'from-violet-500 to-purple-600',
  },
  {
    id: 'homework',
    title: 'Homework Helper',
    description:
      'Enter questions, paste material, or upload images and PDFs for clear, guided problem breakdowns.',
    icon: BookOpen,
    accent: 'from-indigo-500 to-violet-600',
  },
  {
    id: 'explain',
    title: 'Explain Any Topic',
    description:
      'Switch effortlessly between Beginner, Intermediate, and Advanced explanations with real-world examples.',
    icon: Lightbulb,
    accent: 'from-purple-500 to-fuchsia-600',
  },
  {
    id: 'summarizer',
    title: 'Notes Summarizer',
    description:
      'Turn dense readings into clean revision notes, key definitions, and topic-wise outlines without hallucinated facts.',
    icon: FileText,
    accent: 'from-violet-600 to-indigo-600',
  },
  {
    id: 'quiz',
    title: 'Quiz Generator',
    description:
      'Generate custom multiple-choice quizzes, answer interactively, track progress, and review explanations.',
    icon: ClipboardCheck,
    accent: 'from-fuchsia-500 to-purple-600',
  },
  {
    id: 'writing',
    title: 'AI Writing Assistant',
    description:
      'Improve grammar, understand mistakes, clarify sentences, brainstorm essay angles, and structure assignments.',
    icon: PenTool,
    accent: 'from-purple-600 to-violet-700',
  },
  {
    id: 'planner',
    title: 'AI Study Planner',
    description:
      'Build realistic day-by-day study schedules balanced with revision blocks, practice sessions, and breaks.',
    icon: CalendarDays,
    accent: 'from-indigo-600 to-purple-600',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Choose Your Study Tool & Level',
    description:
      'Pick AI Tutor, Homework Helper, Summarizer, Quiz, Writing, or Study Planner and set your learning level.',
  },
  {
    step: '02',
    title: 'Learn Step-by-Step with Gemini AI',
    description:
      'Ask questions, paste lecture notes, or upload homework sheets to get clear, structured explanations.',
  },
  {
    step: '03',
    title: 'Practice, Revise & Master Exams',
    description:
      'Test yourself with instant interactive quizzes and follow a personalized daily study schedule.',
  },
];

const BENEFITS = [
  {
    icon: Brain,
    title: 'True Understanding Over Memorization',
    text: 'Every solution explains why each step works and connects formulas to intuitive concepts.',
  },
  {
    icon: Target,
    title: 'Adaptive to Your Pace',
    text: 'Switch seamlessly between Beginner, Intermediate, and Advanced depth whenever you need.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest, Grounded Assistance',
    text: 'Built with strict academic integrity instructions so notes aren’t padded with invented references.',
  },
  {
    icon: Zap,
    title: 'All-in-One Focused Workspace',
    text: 'Replace scattered tabs with a clean, distraction-free study studio designed specifically for students.',
  },
];

export function LandingPage({
  darkMode,
  onToggleDark,
  onStartLearning,
}: LandingPageProps) {
  const { notify } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      notify('Please fill out your name, email, and message.', 'error');
      return;
    }
    notify('Thanks for reaching out! Your message has been recorded.', 'success');
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  return (
    <div
      id="home"
      className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors"
    >
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#home" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">
              Home
            </a>
            <a href="#features" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">
              Features
            </a>
            <a href="#about" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">
              About
            </a>
            <a href="#contact" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle dark mode"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onStartLearning('dashboard')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm shadow-violet-600/25 transition-all cursor-pointer"
            >
              <span>Start Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-4 space-y-3">
            {['Home', 'Features', 'About', 'Contact'].map((label) => (
              <a
                key={label}
                href={`#${label.toLowerCase()}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-violet-600"
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onStartLearning('dashboard');
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold"
            >
              <span>Start Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl"
        >
          <div className="mx-auto aspect-[1155/678] w-[68rem] bg-gradient-to-tr from-violet-200 via-purple-100 to-indigo-200 dark:from-violet-950/50 dark:via-purple-900/30 dark:to-indigo-950/40 opacity-70" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 dark:bg-violet-950/70 border border-violet-200/80 dark:border-violet-800/70 text-violet-700 dark:text-violet-300 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Powered by Google Gemini AI • Built for Students</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
                Learn Smarter{' '}
                <span className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  with AI.
                </span>
              </h1>

              <p className="text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Your personal AI learning assistant to understand concepts, solve problems,
                summarize notes, and prepare for exams.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onStartLearning('dashboard')}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-semibold text-base shadow-lg shadow-violet-600/30 hover:shadow-violet-600/40 transition-all cursor-pointer"
                >
                  <span>Start Learning</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#features"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-violet-300 dark:hover:border-violet-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-colors"
                >
                  Explore 7 Study Tools
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Step-by-step explanations
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Interactive MCQ quizzes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                  Adaptive study levels
                </span>
              </div>
            </div>

            {/* Interactive Educational Visual */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl">
                <div className="rounded-3xl border border-violet-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-5 sm:p-6 shadow-2xl shadow-violet-900/10">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-violet-100 dark:bg-violet-900/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
                        <Brain className="w-4 h-4" />
                      </span>
                      <div>
                        <div className="text-sm font-semibold">AI Tutor • Calculus & Physics</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Adaptive Level: Intermediate
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                      Live Gemini AI
                    </span>
                  </div>

                  <div className="space-y-3.5 py-4 text-sm">
                    <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-violet-600 text-white px-4 py-2.5 shadow-sm">
                      Why does the derivative of sin(x) equal cos(x)?
                    </div>

                    <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 p-4 space-y-2.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-300">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Step-by-Step Intuition</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 text-xs sm:text-sm leading-relaxed">
                        On the unit circle, a point moves along{' '}
                        <code className="px-1 py-0.5 rounded bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-mono text-xs">
                          (cos x, sin x)
                        </code>
                        . Its vertical rate of change matches the horizontal coordinate{' '}
                        <strong>cos(x)</strong>:
                      </p>
                      <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 p-2.5">
                          <div className="text-slate-400 text-[11px]">At x = 0</div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            Slope = cos(0) = 1
                          </div>
                        </div>
                        <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 p-2.5">
                          <div className="text-slate-400 text-[11px]">At x = π/2</div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            Slope = cos(π/2) = 0
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onStartLearning('quiz')}
                      className="rounded-xl bg-violet-50/80 dark:bg-violet-950/40 hover:bg-violet-100 dark:hover:bg-violet-900/50 p-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] text-violet-600 dark:text-violet-300 font-semibold">
                        Quiz Ready
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                        5 Practice MCQs
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartLearning('summarizer')}
                      className="rounded-xl bg-purple-50/80 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 p-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] text-purple-600 dark:text-purple-300 font-semibold">
                        Notes Digest
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                        Exam Revision
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartLearning('planner')}
                      className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 p-2.5 text-left transition-colors cursor-pointer"
                    >
                      <div className="text-[11px] text-indigo-600 dark:text-indigo-300 font-semibold">
                        Study Plan
                      </div>
                      <div className="text-xs text-slate-700 dark:text-slate-200 font-medium mt-0.5">
                        7-Day Schedule
                      </div>
                    </button>
                  </div>
                </div>

                {/* Floating badge */}
                <div className="hidden sm:flex animate-float-slow absolute -bottom-5 -left-6 items-center gap-2.5 rounded-2xl border border-violet-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 shadow-lg">
                  <span className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center">
                    <ClipboardCheck className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-bold">Instant Feedback</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      All subjects • 24/7
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="py-20 bg-slate-50/70 dark:bg-slate-900/40 border-y border-slate-200/70 dark:border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              Complete Academic Toolkit
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Seven Smart AI Tools in One Student Hub
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Click any tool below to jump straight into the workspace and start learning.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <button
                  key={feat.id}
                  type="button"
                  onClick={() => onStartLearning(feat.id)}
                  className="group text-left rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm hover:shadow-xl hover:shadow-violet-900/5 hover:-translate-y-1 hover:border-violet-300 dark:hover:border-violet-700 transition-all cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${feat.accent} text-white inline-flex items-center justify-center shadow-md shadow-violet-600/20 mb-4`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                    {feat.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {feat.description}
                  </p>
                  <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-violet-600 dark:text-violet-400">
                    <span>Open {feat.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
              How It Works
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              From Confusion to Mastery in Three Steps
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7"
              >
                <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-mono text-xs font-bold mb-4">
                  Step {item.step}
                </span>
                <h3 className="font-display text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About & Student Benefits */}
      <section
        id="about"
        className="py-20 bg-gradient-to-b from-violet-50/60 to-white dark:from-violet-950/20 dark:to-slate-950 border-t border-slate-200/70 dark:border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Why Students Choose EduMate AI
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
                Designed Around Deep Learning & Exam Confidence
              </h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                EduMate AI pairs Google Gemini’s reasoning capabilities with structured educational
                workflows—helping you build real comprehension across STEM, humanities, business,
                and writing.
              </p>
              <button
                type="button"
                onClick={() => onStartLearning('tutor')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 dark:bg-violet-600 hover:bg-slate-800 dark:hover:bg-violet-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Try AI Tutor Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              {BENEFITS.map((b) => {
                const Icon = b.icon;
                return (
                  <div
                    key={b.title}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display font-bold text-base mb-1.5">{b.title}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {b.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-20 border-t border-slate-200/70 dark:border-slate-800/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 sm:p-10 shadow-xl shadow-slate-900/5">
            <div className="text-center mb-8 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Contact & Feedback
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Questions or Classroom Ideas?
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Send a note to the EduMate AI team or jump straight into your study dashboard.
              </p>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Message
                </label>
                <textarea
                  rows={3}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Tell us what subjects or features help you study best..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Message</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 py-10 bg-slate-50/60 dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo size="sm" />
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
            EduMate AI – Smart Education Helper. Built for students with React, Express & Google Gemini API.
          </p>
          <button
            type="button"
            onClick={() => onStartLearning('dashboard')}
            className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
          >
            Launch Dashboard →
          </button>
        </div>
      </footer>
    </div>
  );
}
