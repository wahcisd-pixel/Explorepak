import React, { useState } from 'react';
import { AlertCircle, Lightbulb, Loader2, MessageSquare, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import type { LearningLevel } from '../../types';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ResponseToolbar } from '../ResponseToolbar';
import { useToast } from '../ToastContainer';

const SUGGESTED_TOPICS = [
  'Artificial Intelligence',
  'Cloud Computing',
  'Photosynthesis',
  'Algebra',
  'Computer Networks',
  'DNA Replication',
  'Supply and Demand',
];

const LEVELS: Array<{ value: LearningLevel; hint: string }> = [
  { value: 'Beginner', hint: 'Simple analogies & foundational terms' },
  { value: 'Intermediate', hint: 'Balanced depth, structure & examples' },
  { value: 'Advanced', hint: 'Technical rigor, nuances & edge cases' },
];

interface ExplainTopicProps {
  defaultLevel: LearningLevel;
  ttsRate: number;
  ttsVoiceName: string;
  onFollowUpInTutor: (prompt: string) => void;
}

export function ExplainTopic({
  defaultLevel,
  ttsRate,
  ttsVoiceName,
  onFollowUpInTutor,
}: ExplainTopicProps) {
  const { notify } = useToast();
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<LearningLevel>(defaultLevel || 'Beginner');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    topic: string;
    level: LearningLevel;
    explanation: string;
    model: string;
  } | null>(null);

  const runExplain = async (chosenTopic?: string) => {
    const target = (chosenTopic ?? topic).trim();
    if (!target) {
      notify('Please enter a topic to explain.', 'error');
      return;
    }
    if (chosenTopic) setTopic(chosenTopic);

    setLoading(true);
    setError(null);
    try {
      const res = await api.explainTopic({ topic: target, level });
      setResult(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to explain topic.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runExplain();
        }}
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5 shadow-sm"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Topic to Explain
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Artificial Intelligence, Photosynthesis, Computer Networks..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Explaining...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Explain Topic</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-2.5">
          {LEVELS.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setLevel(item.value)}
              className={`text-left rounded-xl border p-3 transition-all cursor-pointer ${
                level === item.value
                  ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/50 ring-1 ring-violet-500'
                  : 'border-slate-200 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {item.value}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {item.hint}
              </div>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Popular topics:</span>
          {SUGGESTED_TOPICS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => runExplain(item)}
              className="text-xs px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-violet-400 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
            >
              {item}
            </button>
          ))}
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 min-h-[340px] shadow-sm">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
            <div className="text-sm font-semibold">
              Crafting a {level} guide to "{topic}"...
            </div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-800">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  {result.level} Explanation
                </span>
                <h3 className="font-display text-xl font-bold mt-0.5">{result.topic}</h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  onFollowUpInTutor(
                    `I just read a ${result.level} explanation of "${result.topic}". Can we explore a practice example or check my understanding?`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 hover:bg-violet-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Ask Follow-Up in AI Tutor</span>
              </button>
            </div>

            <MarkdownRenderer content={result.explanation} className="text-sm" />

            <ResponseToolbar
              content={result.explanation}
              model={result.model}
              ttsRate={ttsRate}
              ttsVoiceName={ttsVoiceName}
              onRegenerate={() => runExplain(result.topic)}
              regenerating={loading}
              downloadFileName={`${result.topic.toLowerCase().replace(/\s+/g, '-')}-notes.md`}
            />
          </div>
        ) : (
          <div className="py-16 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <Lightbulb className="w-6 h-6" />
            </span>
            <h3 className="font-display font-bold text-base">Clear Explanations at Your Level</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Enter any subject or click a suggested topic above. You’ll get structured headings,
              definitions, examples, and a quick summary.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
