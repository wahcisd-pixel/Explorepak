import { useEffect, useState } from 'react';
import { Check, Copy, Download, RefreshCw, Volume2, Square, Sparkles } from 'lucide-react';
import { isSpeechSupported, speakText, stopSpeaking } from '../lib/speech';
import { useToast } from './ToastContainer';

interface ResponseToolbarProps {
  content: string;
  model?: string | null;
  ttsRate?: number;
  ttsVoiceName?: string;
  onRegenerate?: () => void;
  regenerating?: boolean;
  downloadFileName?: string;
}

export function ResponseToolbar({
  content,
  model,
  ttsRate = 1,
  ttsVoiceName = '',
  onRegenerate,
  regenerating = false,
  downloadFileName,
}: ResponseToolbarProps) {
  const { notify } = useToast();
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      if (speaking) stopSpeaking();
    };
  }, [speaking]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      notify('Response copied to clipboard', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify('Could not copy to clipboard', 'error');
    }
  };

  const handleToggleSpeech = () => {
    if (!isSpeechSupported()) {
      notify('Text-to-speech is not supported in this browser.', 'error');
      return;
    }

    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }

    const started = speakText(content, {
      rate: ttsRate,
      voiceName: ttsVoiceName,
      onEnd: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
    if (started) setSpeaking(true);
  };

  const handleDownload = () => {
    if (!downloadFileName) return;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFileName;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Saved ${downloadFileName}`, 'success');
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-2 border-t border-slate-200/70 dark:border-slate-700/60 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>

        {isSpeechSupported() && (
          <button
            type="button"
            onClick={handleToggleSpeech}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors ${
              speaking
                ? 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {speaking ? (
              <>
                <Square className="w-3 h-3 fill-current" />
                <span>Stop reading</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>Read aloud</span>
              </>
            )}
          </button>
        )}

        {onRegenerate && (
          <button
            type="button"
            onClick={onRegenerate}
            disabled={regenerating}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${regenerating ? 'animate-spin' : ''}`} />
            <span>Regenerate</span>
          </button>
        )}

        {downloadFileName && (
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export .md</span>
          </button>
        )}
      </div>

      {model && (
        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500">
          <Sparkles className="w-3 h-3 text-violet-400" />
          {model}
        </span>
      )}
    </div>
  );
}
