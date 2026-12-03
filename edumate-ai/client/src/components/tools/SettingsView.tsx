import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { isSpeechSupported, speakText, stopSpeaking } from '../../lib/speech';
import type { HealthStatus, LearningLevel, StudentSettings, VerifiedModel } from '../../types';
import { useToast } from '../ToastContainer';
import { SUBJECTS } from './AiTutor';

interface SettingsViewProps {
  settings: StudentSettings;
  onUpdateSettings: (next: Partial<StudentSettings>) => void;
  health: HealthStatus | null;
  onRefreshHealth: () => Promise<void>;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  health,
  onRefreshHealth,
}: SettingsViewProps) {
  const { notify } = useToast();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [models, setModels] = useState<VerifiedModel[]>([]);
  const [checkingModels, setCheckingModels] = useState(false);

  useEffect(() => {
    if (!isSpeechSupported()) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const handleVerifyModels = async () => {
    setCheckingModels(true);
    try {
      await onRefreshHealth();
      const res = await api.getModels();
      setModels(res.models);
      if (res.apiKeyConfigured) {
        notify(`Verified Gemini connection (${res.activeModel})`, 'success');
      } else {
        notify('GEMINI_API_KEY is not configured in .env yet.', 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Model check failed', 'error');
    } finally {
      setCheckingModels(false);
    }
  };

  const handleClearActivity = async () => {
    try {
      await api.clearActivities();
      notify('Recent activity history cleared.', 'info');
    } catch {
      notify('Could not clear activity history.', 'error');
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Student Profile & Preferences */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-5">
        <div>
          <h2 className="font-display font-bold text-lg">Student Preferences</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalize your default subject, learning level, and theme.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Student Name
            </label>
            <input
              type="text"
              value={settings.studentName}
              onChange={(e) => onUpdateSettings({ studentName: e.target.value })}
              placeholder="Your name"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Default Subject
            </label>
            <select
              value={settings.defaultSubject}
              onChange={(e) => onUpdateSettings({ defaultSubject: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Default Learning Level
            </label>
            <select
              value={settings.defaultLevel}
              onChange={(e) =>
                onUpdateSettings({ defaultLevel: e.target.value as LearningLevel })
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-sm font-semibold">Appearance Theme</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between clean Light mode and eye-friendly Dark mode
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold cursor-pointer"
          >
            {settings.darkMode ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Switch to Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-violet-600" />
                <span>Switch to Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* Text-to-Speech Controls */}
      {isSpeechSupported() && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-lg">Read Aloud (Text-to-Speech)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize voice and playback speed for AI responses.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakText(
                  'Hello! I am EduMate AI, ready to help you study smarter today.',
                  {
                    rate: settings.ttsRate,
                    voiceName: settings.ttsVoiceName,
                  }
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-xs font-semibold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Test Voice</span>
            </button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Voice
              </label>
              <select
                value={settings.ttsVoiceName}
                onChange={(e) => {
                  stopSpeaking();
                  onUpdateSettings({ ttsVoiceName: e.target.value });
                }}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
              >
                <option value="">System Default Voice</option>
                {voices.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Speaking Speed: {settings.ttsRate.toFixed(1)}x
              </label>
              <input
                type="range"
                min="0.7"
                max="1.5"
                step="0.1"
                value={settings.ttsRate}
                onChange={(e) => onUpdateSettings({ ttsRate: Number(e.target.value) })}
                className="w-full accent-violet-600 mt-2"
              />
            </div>
          </div>
        </section>
      )}

      {/* Gemini Backend Status */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg">Gemini AI Server Status</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              API keys are stored securely on the server in <code className="font-mono">.env</code> and never exposed to the browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVerifyModels}
            disabled={checkingModels}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
          >
            {checkingModels ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>Verify Model Compatibility</span>
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 p-4 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">GEMINI_API_KEY Status</span>
            {health?.apiKeyConfigured ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Configured on server
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                Not configured (set GEMINI_API_KEY in .env)
              </span>
            )}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Configured Model</span>
            <span className="font-mono font-semibold">{health?.configuredModel || '—'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Active Verified Model</span>
            <span className="font-mono font-semibold text-violet-600 dark:text-violet-400">
              {health?.activeModel || '—'}
            </span>
          </div>
          {health?.warning && (
            <div className="pt-2 text-amber-600 dark:text-amber-400">{health.warning}</div>
          )}
        </div>

        {models.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Compatible Models Available for Your Key ({models.length}):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {models.slice(0, 14).map((m) => (
                <span
                  key={m.name}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                    m.name === health?.activeModel
                      ? 'bg-violet-50 border-violet-300 text-violet-700 dark:bg-violet-950/60 dark:border-violet-700 dark:text-violet-300'
                      : 'bg-slate-50 border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400'
                  }`}
                >
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Workspace Data */}
      <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-base">Workspace History</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clear recent activity items shown on your Dashboard home screen.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearActivity}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-semibold cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear Activity Log</span>
        </button>
      </section>
    </div>
  );
}
