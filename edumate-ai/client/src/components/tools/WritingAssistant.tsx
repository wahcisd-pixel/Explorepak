import React, { useState } from 'react';
import { AlertCircle, Loader2, PenTool, Sparkles } from 'lucide-react';
import { api } from '../../lib/api';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ResponseToolbar } from '../ResponseToolbar';
import { useToast } from '../ToastContainer';

type WritingMode =
  | 'improve_grammar'
  | 'explain_mistakes'
  | 'clarity'
  | 'outline'
  | 'brainstorm'
  | 'academic_polish'
  | 'assignment_guide';

const WRITING_MODES: Array<{ id: WritingMode; label: string; desc: string }> = [
  { id: 'improve_grammar', label: 'Improve Grammar', desc: 'Fix grammar, spelling & punctuation' },
  { id: 'explain_mistakes', label: 'Explain Mistakes', desc: 'Learn the grammar rules behind fixes' },
  { id: 'clarity', label: 'Improve Clarity', desc: 'Make sentences sharper & smoother' },
  { id: 'outline', label: 'Generate Outline', desc: 'Structured essay or report plan' },
  { id: 'brainstorm', label: 'Brainstorm Ideas', desc: 'Explore thesis angles & arguments' },
  { id: 'academic_polish', label: 'Academic Tone', desc: 'Elevate paragraphs for coursework' },
  { id: 'assignment_guide', label: 'Assignment Guide', desc: 'Step-by-step writing coaching' },
];

interface WritingAssistantProps {
  ttsRate: number;
  ttsVoiceName: string;
}

export function WritingAssistant({ ttsRate, ttsVoiceName }: WritingAssistantProps) {
  const { notify } = useToast();
  const [mode, setMode] = useState<WritingMode>('improve_grammar');
  const [text, setText] = useState('');
  const [instructions, setInstructions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ text: string; model: string } | null>(null);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (text.trim().length < 5) {
      notify('Please enter your draft, sentence, or essay topic.', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await api.assistWriting({
        text: text.trim(),
        mode,
        instructions: instructions.trim(),
      });
      setResult({ text: res.result, model: res.model });
      notify('Writing feedback ready!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to process writing request.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
            <PenTool className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-base">AI Writing Assistant</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Improve academic writing while learning why
            </p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
            Writing Assistance Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            {WRITING_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`text-left rounded-xl border p-2.5 transition-all cursor-pointer ${
                  mode === m.id
                    ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/50 ring-1 ring-violet-500'
                    : 'border-slate-200 dark:border-slate-800 hover:border-violet-300'
                }`}
              >
                <div className="text-xs font-semibold">{m.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {m.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Your Draft, Paragraph, or Essay Prompt
          </label>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a paragraph to polish, or describe the essay/assignment topic you want to outline or brainstorm..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Assignment Requirements / Target Audience (Optional)
          </label>
          <input
            type="text"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="e.g., 800-word persuasive essay, first-year biology lab report"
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
              <span>Reviewing Writing...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Run Writing Assistant</span>
            </>
          )}
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 min-h-[440px] shadow-sm">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
            <div className="text-sm font-semibold">Analyzing style, grammar, and structure...</div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        ) : result ? (
          <div>
            <MarkdownRenderer content={result.text} className="text-sm" />
            <ResponseToolbar
              content={result.text}
              model={result.model}
              ttsRate={ttsRate}
              ttsVoiceName={ttsVoiceName}
              onRegenerate={() => handleSubmit()}
              regenerating={loading}
              downloadFileName="edumate-writing-feedback.md"
            />
          </div>
        ) : (
          <div className="py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <PenTool className="w-6 h-6" />
            </span>
            <h3 className="font-display font-bold text-base">Write Clearly & Learn Every Rule</h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Choose a writing mode, paste your draft or topic, and receive clear revisions paired
              with learning-focused explanations.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
