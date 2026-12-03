import type {
  ActivityItem,
  ChatMessage,
  Conversation,
  HealthStatus,
  LearningLevel,
  QuizAttempt,
  QuizData,
  StudyPlanData,
  StudyPlanRecord,
  VerifiedModel,
} from '../types';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      data?.error || `Request failed (${res.status})`,
      res.status,
      data?.code
    );
  }
  return data as T;
}

export const api = {
  getHealth: () => requestJson<HealthStatus>('/api/health'),

  getModels: () =>
    requestJson<{
      apiKeyConfigured: boolean;
      configuredModel: string;
      activeModel: string;
      verified: boolean;
      warning: string | null;
      models: VerifiedModel[];
    }>('/api/models'),

  // AI Tutor
  sendTutorMessage: (payload: {
    conversationId?: string;
    message: string;
    subject: string;
    learningLevel: LearningLevel;
    history: Array<{ role: 'user' | 'model'; content: string }>;
    regenerate?: boolean;
  }) =>
    requestJson<{
      conversationId: string;
      messageId: string;
      reply: string;
      model: string;
    }>('/api/ai/tutor', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Homework Helper
  solveHomework: (formData: FormData) =>
    requestJson<{
      explanation: string;
      model: string;
      fileName: string | null;
    }>('/api/ai/homework', {
      method: 'POST',
      body: formData,
    }),

  // Explain Topic
  explainTopic: (payload: { topic: string; level: LearningLevel }) =>
    requestJson<{
      topic: string;
      level: LearningLevel;
      explanation: string;
      model: string;
    }>('/api/ai/explain', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Notes Summarizer
  summarizeNotes: (payload: {
    notes: string;
    format: 'short' | 'detailed' | 'key_points' | 'definitions' | 'revision' | 'headings';
    allowExtraExplanations: boolean;
  }) =>
    requestJson<{
      summary: string;
      format: string;
      model: string;
    }>('/api/ai/summarize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Quiz Generator
  generateQuiz: (payload: {
    topic: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    numQuestions: number;
  }) =>
    requestJson<{
      quiz: QuizData;
      model: string;
    }>('/api/ai/quiz', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Writing Assistant
  assistWriting: (payload: {
    text: string;
    mode:
      | 'improve_grammar'
      | 'explain_mistakes'
      | 'clarity'
      | 'outline'
      | 'brainstorm'
      | 'academic_polish'
      | 'assignment_guide';
    instructions?: string;
  }) =>
    requestJson<{
      result: string;
      mode: string;
      model: string;
    }>('/api/ai/writing', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Study Planner
  generateStudyPlan: (payload: {
    subject: string;
    topics: string;
    examDate: string;
    availability: string;
    goals?: string;
  }) =>
    requestJson<StudyPlanRecord & { model: string }>('/api/ai/planner', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Conversations & Workspace
  listConversations: (query = '') =>
    requestJson<{ conversations: Conversation[] }>(
      `/api/conversations${query ? `?q=${encodeURIComponent(query)}` : ''}`
    ),

  createConversation: (payload: {
    title: string;
    subject: string;
    learningLevel: LearningLevel;
  }) =>
    requestJson<{ conversation: Conversation }>('/api/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getConversation: (id: string) =>
    requestJson<{ conversation: Conversation; messages: ChatMessage[] }>(
      `/api/conversations/${encodeURIComponent(id)}`
    ),

  clearConversationMessages: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(id)}/messages`, {
      method: 'DELETE',
    }),

  deleteConversation: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getActivities: () => requestJson<{ activities: ActivityItem[] }>('/api/activity'),

  clearActivities: () =>
    requestJson<{ ok: boolean }>('/api/activity', { method: 'DELETE' }),

  getPlans: () => requestJson<{ plans: StudyPlanRecord[] }>('/api/plans'),

  togglePlanTask: (planId: string, taskId: string, completed: boolean) =>
    requestJson<{ plan: StudyPlanData }>(`/api/plans/${encodeURIComponent(planId)}/toggle-task`, {
      method: 'PATCH',
      body: JSON.stringify({ taskId, completed }),
    }),

  deletePlan: (planId: string) =>
    requestJson<{ ok: boolean }>(`/api/plans/${encodeURIComponent(planId)}`, {
      method: 'DELETE',
    }),

  getQuizAttempts: () => requestJson<{ attempts: QuizAttempt[] }>('/api/quizzes'),

  saveQuizAttempt: (payload: {
    topic: string;
    difficulty: string;
    score: number;
    total: number;
    quiz: QuizData;
  }) =>
    requestJson<{ id: string; createdAt: string }>('/api/quizzes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
