import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  FileUp,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { LearningLevel } from '../../types';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ResponseToolbar } from '../ResponseToolbar';
import { useToast } from '../ToastContainer';
import { SUBJECTS } from './AiTutor';

interface HomeworkHelperProps {
  defaultSubject: string;
  defaultLevel: LearningLevel;
  ttsRate: number;
  ttsVoiceName: string;
}

export function HomeworkHelper({
  defaultSubject,
  defaultLevel,
  ttsRate,
  ttsVoiceName,
}: HomeworkHelperProps) {
  const { notify } = useToast();
  const [question, setQuestion] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [subject, setSubject] = useState(defaultSubject || 'General');
  const [level, setLevel] = useState<LearningLevel>(defaultLevel || 'Intermediate');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ explanation: string; model: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (selected: File | null) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (!selected) {
      setFile(null);
      return;
    }
    if (selected.size > 8 * 1024 * 1024) {
      notify('File exceeds 8 MB limit.', 'error');
      return;
    }
    setFile(selected);
    if (selected.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(selected));
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!question.trim() && !pastedText.trim() && !file) {
      notify('Enter a question, paste text, or upload a supported file.', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('question', question.trim());
      formData.append('pastedText', pastedText.trim());
      formData.append('subject', subject);
      formData.append('learningLevel', level);
      if (file) {
        formData.append('file', file);
      }

      const res = await api.solveHomework(formData);
      setResult({ explanation: res.explanation, model: res.model });
      notify('Step-by-step homework breakdown ready!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to analyze homework.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4 shadow-sm"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </span>
          <div>
            <h2 className="font-display font-bold text-base">Homework Problem Input</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Guided steps & concepts so you master the method
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Subject
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Learning Level
            </label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as LearningLevel)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Your Question
          </label>
          <textarea
            rows={3}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Find the derivative of f(x) = (3x² + 1)⁵ using the chain rule, or explain why my code loops infinitely..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
            Paste Text / Code / Problem Context (Optional)
          </label>
          <textarea
            rows={3}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste textbook excerpts, equations, or code snippets..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
            Upload Worksheet Image, PDF, or Text File (Optional, max 8 MB)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.txt,.md,.csv,.json,.py,.js,.ts,.java,.c,.cpp"
            onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            className="hidden"
          />

          {!file ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-600 bg-slate-50/60 dark:bg-slate-950/60 p-4 text-center transition-colors cursor-pointer"
            >
              <FileUp className="w-5 h-5 text-violet-500 mx-auto mb-1.5" />
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Click to attach PNG, JPG, PDF, or text/code file
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Analyzed securely on the server with Gemini multimodal AI
              </div>
            </button>
          ) : (
            <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Uploaded homework preview"
                    className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
                  />
                ) : (
                  <span className="w-10 h-10 rounded-lg bg-violet-100 dark:bg-violet-900 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{file.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleFileChange(null)}
                aria-label="Remove attached file"
                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-all cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing & Breaking Down Steps...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Analyze & Solve Step-by-Step</span>
            </>
          )}
        </button>
      </form>

      {/* Output Panel */}
      <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 min-h-[420px] shadow-sm">
        {loading ? (
          <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center space-y-3">
            <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
            <div className="text-sm font-semibold">Breaking down your homework problem...</div>
            <div className="text-xs text-slate-400">
              Identifying concepts, steps, and verification checks
            </div>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>{error}</div>
          </div>
        ) : result ? (
          <div>
            <MarkdownRenderer content={result.explanation} className="text-sm" />
            <ResponseToolbar
              content={result.explanation}
              model={result.model}
              ttsRate={ttsRate}
              ttsVoiceName={ttsVoiceName}
              onRegenerate={() => handleSubmit()}
              regenerating={loading}
              downloadFileName="homework-walkthrough.md"
            />
          </div>
        ) : (
          <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3">
            <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
              <BookOpen className="w-6 h-6" />
            </span>
            <h3 className="font-display font-bold text-base">
              Step-by-Step Guided Solutions
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              Submit a question, paste text, or attach a worksheet photo/PDF on the left. EduMate AI
              will break the problem into clear steps and explain the underlying concepts.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
