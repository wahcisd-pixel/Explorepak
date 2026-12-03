import React, { useRef, useState } from 'react';
import { AlertCircle, FileText, FileUp, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ResponseToolbar } from '../ResponseToolbar';
import { useToast } from '../ToastContainer';

type SummaryFormat =
  | 'short'
  | 'detailed'
  | 'key_points'
  | 'definitions'
  | 'revision'
  | 'headings';

const FORMAT_OPTIONS: Array<{ id: SummaryFormat; label: string; desc: string }> = [
  { id: 'short', label: 'Short Summary', desc: 'Quick, concise overview' },
  { id: 'detailed', label: 'Detailed Summary', desc: 'Thorough structured digest' },
  { id: 'key_points', label: 'Important Points', desc: 'High-priority bullet list' },
  { id: 'definitions', label: 'Key Definitions', desc: 'Terms & formulas table/list' },
  { id: 'revision', label: 'Exam Revision Notes', desc: 'High-yield recall format' },
  { id: 'headings', label: 'Topic-Wise Headings', desc: 'Organized by subtopics' },
];

interface NotesSummarizerProps {
  ttsRate: number;
  ttsVoiceName: string;
}

export function NotesSummarizer({ ttsRate, ttsVoiceName }: NotesSummarizerProps) {
  const { notify } = useToast();
  const [notes, setNotes] = useState('');
  const [format, setFormat] = useState<SummaryFormat>('revision');
  const [allowExtraExplanations, setAllowExtraExplanations] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ summary: string; model: string } | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleLoadTextFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      notify('Text file must be under 1 MB.', 'error');
      return;
    }
    const text = await file.text();
    setNotes(text.slice(0, 55000));
    notify(`Loaded ${file.name}`, 'info');
    e.target.value = '';
  };

  const handleSummarize = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (notes.trim().length < 20) {
      notify('Please paste at least 20 characters of study notes.', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.summarizeNotes({
        notes: notes.trim(),
        format,
        allowExtraExplanations,
      });
      setResult({ summary: res.summary, model: res.model });
      notify('Study notes organized!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to summarize notes.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSummarize}
        className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display font-bold text-base">Paste Study Material</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {wordCount} words
              </p>
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.csv"
            onChange={handleLoadTextFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>Load .txt/.md</span>
          </button>
        </div>

        <textarea
          rows={9}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Paste lecture notes, textbook paragraphs, or study handouts here..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
        />

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            Output Format
          </label>
          <div className="grid grid-cols-2 gap-2">
            {FORMAT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFormat(opt.id)}
                className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                  format === opt.id
                    ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/50 ring-1 ring-violet-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-violet-300'
                }`}
              >
                <div className="text-xs font-semibold">{opt.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={!allowExtraExplanations}
            onChange={(e) => setAllowExtraExplanations(!e.target.checked)}
            className="mt-0.5 rounded accent-violet-600"
          />
          <div className="text-xs">
            <div className="font-semibold inline-flex items-center gap-1 text-slate-800 dark:text-slate-100">
              <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
              Strict source grounding (Recommended)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Only summarize information present in your pasted notes without adding outside facts.
            </div>
          </div>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Summarizing Notes...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Summary</span>
            </>
          )}
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 min-h-[440px] shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
            <div className="text-sm font-semibold">Organizing your study notes...</div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        ) : result ? (
          <div>
            <MarkdownRenderer content={result.summary} className="text-sm" />
            <ResponseToolbar
              content={result.summary}
              model={result.model}
              ttsRate={ttsRate}
              ttsVoiceName={ttsVoiceName}
              onRegenerate={() => handleSummarize()}
              regenerating={loading}
              downloadFileName={`edumate-${format}-notes.md`}
            />
          </div>
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </span>
            <h3 className="font-display font-bold text-base">Clean, Faithful Study Summaries</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Paste your notes, choose how you want them structured, and export or listen aloud
              for quick exam revision.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
