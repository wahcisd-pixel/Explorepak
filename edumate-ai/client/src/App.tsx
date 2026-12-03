import { useCallback, useEffect, useState } from 'react';
import { DashboardLayout } from './components/DashboardLayout';
import { LandingPage } from './components/LandingPage';
import { ToastProvider } from './components/ToastContainer';
import { AiTutor } from './components/tools/AiTutor';
import { DashboardHome } from './components/tools/DashboardHome';
import { ExplainTopic } from './components/tools/ExplainTopic';
import { HomeworkHelper } from './components/tools/HomeworkHelper';
import { NotesSummarizer } from './components/tools/NotesSummarizer';
import { QuizGenerator } from './components/tools/QuizGenerator';
import { SettingsView } from './components/tools/SettingsView';
import { StudyPlanner } from './components/tools/StudyPlanner';
import { WritingAssistant } from './components/tools/WritingAssistant';
import { api } from './lib/api';
import type { HealthStatus, StudentSettings, ToolId } from './types';

const SETTINGS_STORAGE_KEY = 'edumate_student_settings_v1';

const VALID_TOOLS: ToolId[] = [
  'dashboard',
  'tutor',
  'homework',
  'explain',
  'summarizer',
  'quiz',
  'writing',
  'planner',
  'settings',
];

const DEFAULT_SETTINGS: StudentSettings = {
  studentName: 'Student',
  defaultSubject: 'General',
  defaultLevel: 'Intermediate',
  darkMode: false,
  ttsRate: 1,
  ttsVoiceName: '',
};

function loadSettings(): StudentSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function parseRouteFromHash(): { view: 'landing' | 'app'; tool: ToolId } {
  const hash = window.location.hash;
  if (hash.startsWith('#/app')) {
    const part = hash.replace(/^#\/app\/?/, '') as ToolId;
    if (VALID_TOOLS.includes(part)) {
      return { view: 'app', tool: part };
    }
    return { view: 'app', tool: 'dashboard' };
  }
  return { view: 'landing', tool: 'dashboard' };
}

function EduMateShell() {
  const initialRoute = parseRouteFromHash();
  const [view, setView] = useState<'landing' | 'app'>(initialRoute.view);
  const [activeTool, setActiveTool] = useState<ToolId>(initialRoute.tool);
  const [settings, setSettings] = useState<StudentSettings>(loadSettings);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [tutorInitialPrompt, setTutorInitialPrompt] = useState<string | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const h = await api.getHealth();
      setHealth(h);
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash();
      setView(next.view);
      setActiveTool(next.tool);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const updateSettings = (patch: Partial<StudentSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const navigateToApp = (tool: ToolId = 'dashboard') => {
    setView('app');
    setActiveTool(tool);
    window.location.hash = `#/app/${tool}`;
    window.scrollTo({ top: 0 });
  };

  const navigateHome = () => {
    setView('landing');
    window.location.hash = '#/';
    window.scrollTo({ top: 0 });
  };

  const launchTutorWithPrompt = (prompt: string) => {
    setTutorInitialPrompt(prompt);
    navigateToApp('tutor');
  };

  if (view === 'landing') {
    return (
      <LandingPage
        darkMode={settings.darkMode}
        onToggleDark={() => updateSettings({ darkMode: !settings.darkMode })}
        onStartLearning={(tool) => navigateToApp(tool || 'dashboard')}
      />
    );
  }

  return (
    <DashboardLayout
      activeTool={activeTool}
      onSelectTool={navigateToApp}
      onBackHome={navigateHome}
      darkMode={settings.darkMode}
      onToggleDark={() => updateSettings({ darkMode: !settings.darkMode })}
      health={health}
      studentName={settings.studentName}
    >
      {activeTool === 'dashboard' && (
        <DashboardHome
          studentName={settings.studentName}
          onNavigateTool={navigateToApp}
          onQuickAskTutor={launchTutorWithPrompt}
        />
      )}

      {activeTool === 'tutor' && (
        <AiTutor
          defaultSubject={settings.defaultSubject}
          defaultLevel={settings.defaultLevel}
          ttsRate={settings.ttsRate}
          ttsVoiceName={settings.ttsVoiceName}
          initialPrompt={tutorInitialPrompt}
          onConsumeInitialPrompt={() => setTutorInitialPrompt(null)}
        />
      )}

      {activeTool === 'homework' && (
        <HomeworkHelper
          defaultSubject={settings.defaultSubject}
          defaultLevel={settings.defaultLevel}
          ttsRate={settings.ttsRate}
          ttsVoiceName={settings.ttsVoiceName}
        />
      )}

      {activeTool === 'explain' && (
        <ExplainTopic
          defaultLevel={settings.defaultLevel}
          ttsRate={settings.ttsRate}
          ttsVoiceName={settings.ttsVoiceName}
          onFollowUpInTutor={launchTutorWithPrompt}
        />
      )}

      {activeTool === 'summarizer' && (
        <NotesSummarizer
          ttsRate={settings.ttsRate}
          ttsVoiceName={settings.ttsVoiceName}
        />
      )}

      {activeTool === 'quiz' && <QuizGenerator />}

      {activeTool === 'writing' && (
        <WritingAssistant
          ttsRate={settings.ttsRate}
          ttsVoiceName={settings.ttsVoiceName}
        />
      )}

      {activeTool === 'planner' && <StudyPlanner />}

      {activeTool === 'settings' && (
        <SettingsView
          settings={settings}
          onUpdateSettings={updateSettings}
          health={health}
          onRefreshHealth={refreshHealth}
        />
      )}
    </DashboardLayout>
  );
}

export function App() {
  return (
    <ToastProvider>
      <EduMateShell />
    </ToastProvider>
  );
}

export default App;
