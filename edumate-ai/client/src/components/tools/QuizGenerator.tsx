import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ClipboardCheck,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { QuizAttempt, QuizData } from '../../types';
import { useToast } from '../ToastContainer';

export function QuizGenerator() {
  const { notify } = useToast();
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);

  const loadAttempts = () => {
    api
      .getQuizAttempts()
      .then((res) => setAttempts(res.attempts))
      .catch(() => {});
  };

  useEffect(() => {
    loadAttempts();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim().length < 2) {
      notify('Please enter a quiz topic.', 'error');
      return;
    }

    setLoading(true);
    setError(null);
    setQuiz(null);
    setAnswers({});
    setSubmitted(false);

    try {
      const res = await api.generateQuiz({
        topic: topic.trim(),
        difficulty,
        numQuestions,
      });
      setQuiz(res.quiz);
      notify(`Generated ${res.quiz.questions.length}-question quiz!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate quiz.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: number, optionIndex: number) => {
    if (submitted) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmitQuiz = async () => {
    if (!quiz) return;
    const unanswered = quiz.questions.filter((q) => answers[q.id] === undefined).length;
    if (unanswered > 0) {
      notify(`Please answer all questions (${unanswered} remaining).`, 'info');
      return;
    }

    setSubmitted(true);
    const score = quiz.questions.reduce(
      (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
      0
    );

    try {
      await api.saveQuizAttempt({
        topic: quiz.topic,
        difficulty: quiz.difficulty,
        score,
        total: quiz.questions.length,
        quiz,
      });
      loadAttempts();
    } catch {
      // non-blocking
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const answeredCount = quiz
    ? quiz.questions.filter((q) => answers[q.id] !== undefined).length
    : 0;
  const totalCount = quiz?.questions.length ?? 0;
  const progressPct = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
  const score =
    quiz && submitted
      ? quiz.questions.reduce(
          (acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc),
          0
        )
      : 0;
  const scorePct = totalCount > 0 ? Math.round((score / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Quiz Builder Form */}
      <form
        onSubmit={handleGenerate}
        className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="grid md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Quiz Topic
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Cell Biology, World War II, Data Structures, Calculus..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Difficulty
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Questions
            </label>
            <select
              value={numQuestions}
              onChange={(e) => setNumQuestions(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              {[3, 5, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} MCQs
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={loading || !topic.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>{loading ? 'Building...' : 'Generate'}</span>
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 flex items-start gap-3 text-sm text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Quiz Player */}
        <div className="lg:col-span-8">
          {loading ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-violet-600 animate-spin mx-auto" />
              <div className="text-sm font-semibold">
                Generating {numQuestions} {difficulty} questions on "{topic}"...
              </div>
            </div>
          ) : quiz ? (
            <div className="space-y-5">
              {/* Progress & Score Banner */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                      {quiz.difficulty} • Multiple Choice
                    </span>
                    <h3 className="font-display text-lg font-bold">{quiz.title}</h3>
                  </div>

                  {submitted ? (
                    <div className="flex items-center gap-3">
                      <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-200 font-bold text-sm">
                        <Award className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        <span>
                          Score: {score}/{totalCount} ({scorePct}%)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleRetake}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retake</span>
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-slate-500">
                      Answered {answeredCount} of {totalCount}
                    </span>
                  )}
                </div>

                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-300"
                    style={{ width: `${submitted ? scorePct : progressPct}%` }}
                  />
                </div>
              </div>

              {/* Questions */}
              {quiz.questions.map((q, qIdx) => {
                const selected = answers[q.id];
                const isCorrect = selected === q.correctIndex;

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                        <span className="text-violet-600 dark:text-violet-400 mr-2">
                          Q{qIdx + 1}.
                        </span>
                        {q.question}
                      </h4>
                      {submitted &&
                        (isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                        ) : (
                          <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                        ))}
                    </div>

                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = selected === optIdx;
                        const isAnswer = q.correctIndex === optIdx;

                        let optionStyle =
                          'border-slate-200 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700 bg-slate-50/50 dark:bg-slate-950/60';
                        if (!submitted && isSelected) {
                          optionStyle =
                            'border-violet-500 bg-violet-50 dark:bg-violet-950/60 ring-1 ring-violet-500';
                        } else if (submitted && isAnswer) {
                          optionStyle =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100';
                        } else if (submitted && isSelected && !isAnswer) {
                          optionStyle =
                            'border-rose-400 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={submitted}
                            onClick={() => handleSelectOption(q.id, optIdx)}
                            className={`w-full text-left flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition-all ${
                              submitted ? 'cursor-default' : 'cursor-pointer'
                            } ${optionStyle}`}
                          >
                            <span className="w-6 h-6 rounded-full border border-current/25 inline-flex items-center justify-center text-xs font-bold shrink-0">
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <span className="flex-1">{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {submitted && (
                      <div
                        className={`rounded-xl p-3.5 text-xs sm:text-sm leading-relaxed border ${
                          isCorrect
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
                            : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900 text-amber-950 dark:text-amber-200'
                        }`}
                      >
                        <div className="font-bold mb-1">
                          {isCorrect
                            ? 'Correct!'
                            : `Correct Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                        </div>
                        <p>{q.explanation}</p>
                      </div>
                    )}
                  </div>
                );
              })}

              {!submitted && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-semibold text-sm shadow-md cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Submit Answers</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
              <span className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 inline-flex items-center justify-center">
                <ClipboardCheck className="w-6 h-6" />
              </span>
              <h3 className="font-display font-bold text-base">Practice Quizzes on Any Subject</h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Enter a topic, choose difficulty and question count, and generate an interactive
                multiple-choice quiz with instant explanations.
              </p>
            </div>
          )}
        </div>

        {/* Quiz History */}
        <aside className="lg:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-violet-600" />
            <h3 className="font-display font-bold text-sm">Recent Quiz Attempts</h3>
          </div>

          {attempts.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              Completed quizzes will be saved here for review.
            </p>
          ) : (
            <div className="space-y-2.5">
              {attempts.map((att) => (
                <button
                  key={att.id}
                  type="button"
                  onClick={() => {
                    setQuiz(att.quiz);
                    setAnswers({});
                    setSubmitted(false);
                    notify(`Loaded "${att.topic}" quiz to practice again`, 'info');
                  }}
                  className="w-full text-left rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 hover:border-violet-300 dark:hover:border-violet-700 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold truncate">{att.topic}</span>
                    <span className="px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 text-[11px] font-bold">
                      {att.score}/{att.total}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {att.difficulty} • {new Date(att.createdAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
