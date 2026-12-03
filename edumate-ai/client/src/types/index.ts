export type ToolId =
  | 'dashboard'
  | 'tutor'
  | 'homework'
  | 'explain'
  | 'summarizer'
  | 'quiz'
  | 'writing'
  | 'planner'
  | 'settings';

export type LearningLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Conversation {
  id: string;
  title: string;
  subject: string;
  learning_level: LearningLevel;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message?: string | null;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'model';
  content: string;
  model?: string | null;
  created_at: string;
}

export interface ActivityItem {
  id: string;
  tool: string;
  title: string;
  summary: string;
  metadata_json: string | null;
  created_at: string;
}

export interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizData {
  title: string;
  topic: string;
  difficulty: string;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  topic: string;
  difficulty: string;
  score: number;
  total: number;
  quiz: QuizData;
  createdAt: string;
}

export interface StudyTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudySession {
  id: string;
  dayLabel: string;
  dateLabel: string;
  focusTopic: string;
  sessionType: 'Study' | 'Revision' | 'Practice' | 'Break';
  durationMinutes: number;
  priority: 'High' | 'Medium' | 'Low';
  tasks: StudyTask[];
}

export interface StudyPlanData {
  planTitle: string;
  overview: string;
  priorities: Array<{
    topic: string;
    priority: 'High' | 'Medium' | 'Low';
    reason: string;
  }>;
  sessions: StudySession[];
}

export interface StudyPlanRecord {
  id: string;
  subject: string;
  examDate: string;
  goals: string;
  plan: StudyPlanData;
  createdAt: string;
}

export interface HealthStatus {
  status: string;
  apiKeyConfigured: boolean;
  configuredModel: string;
  activeModel: string;
  modelVerified: boolean;
  warning: string | null;
}

export interface VerifiedModel {
  name: string;
  displayName: string;
  supportedActions: string[];
  inputTokenLimit?: number;
  outputTokenLimit?: number;
}

export interface StudentSettings {
  studentName: string;
  defaultSubject: string;
  defaultLevel: LearningLevel;
  darkMode: boolean;
  ttsRate: number;
  ttsVoiceName: string;
}
