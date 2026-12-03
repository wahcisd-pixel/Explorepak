import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Eraser,
  History,
  MessageSquarePlus,
  Search,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import type { ChatMessage, Conversation, LearningLevel } from '../../types';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { ResponseToolbar } from '../ResponseToolbar';
import { useToast } from '../ToastContainer';

export const SUBJECTS = [
  'General',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'English',
  'Business',
  'History',
];

const LEVELS: LearningLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

const STARTER_QUESTIONS = [
  'Explain Bayes’ Theorem simply with an intuitive example.',
  'How does recursion work in Python? Show a trace.',
  'Walk me through balancing a redox chemical equation.',
  'What caused the Industrial Revolution and what were its key effects?',
];

interface AiTutorProps {
  defaultSubject: string;
  defaultLevel: LearningLevel;
  ttsRate: number;
  ttsVoiceName: string;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
}

export function AiTutor({
  defaultSubject,
  defaultLevel,
  ttsRate,
  ttsVoiceName,
  initialPrompt,
  onConsumeInitialPrompt,
}: AiTutorProps) {
  const { notify } = useToast();
  const [subject, setSubject] = useState(defaultSubject || 'General');
  const [level, setLevel] = useState<LearningLevel>(defaultLevel || 'Intermediate');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const handledInitialPromptRef = useRef<string | null>(null);

  const loadConversations = useCallback(async (q = '') => {
    try {
      const res = await api.listConversations(q);
      setConversations(res.conversations);
    } catch {
      // ignore initial load error
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadConversations(searchQuery);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery, loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = useCallback(
    async (textToSend: string, options?: { regenerate?: boolean; overrideHistory?: ChatMessage[] }) => {
      const trimmed = textToSend.trim();
      if (!trimmed || loading) return;

      setError(null);
      const baseMessages = options?.overrideHistory ?? messages;

      if (!options?.regenerate) {
        const tempUserMsg: ChatMessage = {
          id: `temp-user-${Date.now()}`,
          conversation_id: activeConvId || 'pending',
          role: 'user',
          content: trimmed,
          created_at: new Date().toISOString(),
        };
        setMessages([...baseMessages, tempUserMsg]);
        setInput('');
      }

      setLoading(true);
      try {
        const historyPayload = baseMessages.slice(-20).map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const res = await api.sendTutorMessage({
          conversationId: activeConvId,
          message: trimmed,
          subject,
          learningLevel: level,
          history: historyPayload,
          regenerate: options?.regenerate,
        });

        setActiveConvId(res.conversationId);
        const aiMsg: ChatMessage = {
          id: res.messageId,
          conversation_id: res.conversationId,
          role: 'model',
          content: res.reply,
          model: res.model,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) =>
          options?.regenerate
            ? [...baseMessages, aiMsg]
            : [...prev.map((m) => ({ ...m, conversation_id: res.conversationId })), aiMsg]
        );
        loadConversations(searchQuery);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to get AI response.';
        setError(msg);
        notify(msg, 'error');
      } finally {
        setLoading(false);
      }
    },
    [activeConvId, level, loading, loadConversations, messages, notify, searchQuery, subject]
  );

  // Handle incoming prompt from Dashboard quick-ask or Explain Topic follow-up
  useEffect(() => {
    if (initialPrompt && initialPrompt !== handledInitialPromptRef.current) {
      handledInitialPromptRef.current = initialPrompt;
      setActiveConvId(undefined);
      setMessages([]);
      onConsumeInitialPrompt?.();
      sendMessage(initialPrompt, { overrideHistory: [] });
    }
  }, [initialPrompt, onConsumeInitialPrompt, sendMessage]);

  const handleSelectConversation = async (conv: Conversation) => {
    try {
      const data = await api.getConversation(conv.id);
      setActiveConvId(conv.id);
      setSubject(data.conversation.subject || defaultSubject);
      setLevel(data.conversation.learning_level || defaultLevel);
      setMessages(data.messages);
      setError(null);
      setHistoryOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load conversation', 'error');
    }
  };

  const handleNewConversation = () => {
    setActiveConvId(undefined);
    setMessages([]);
    setError(null);
    setHistoryOpen(false);
  };

  const handleClearConversation = async () => {
    if (activeConvId) {
      try {
        await api.clearConversationMessages(activeConvId);
      } catch {
        // ignore
      }
    }
    setMessages([]);
    setError(null);
    loadConversations(searchQuery);
    notify('Conversation cleared', 'info');
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteConversation(id);
      if (activeConvId === id) {
        setActiveConvId(undefined);
        setMessages([]);
      }
      loadConversations(searchQuery);
      notify('Conversation deleted', 'info');
    } catch {
      notify('Failed to delete conversation', 'error');
    }
  };

  const handleRegenerateLast = () => {
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const lastUserMsg = messages[actualIdx];
    const trimmedHistory = messages.slice(0, actualIdx + 1);
    setMessages(trimmedHistory);
    sendMessage(lastUserMsg.content, { regenerate: true, overrideHistory: messages.slice(0, actualIdx) });
  };

  const historyPanel = (
    <div className="flex flex-col h-full">
      <div className="p-3.5 border-b border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Chat History
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="xl:hidden p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {conversations.length === 0 ? (
          <div className="py-10 px-3 text-center text-xs text-slate-400">
            {searchQuery ? 'No matching conversations.' : 'Your tutor chats will appear here.'}
          </div>
        ) : (
          conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => handleSelectConversation(conv)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectConversation(conv);
              }}
              className={`group flex items-start justify-between gap-2 rounded-xl px-3 py-2.5 text-left cursor-pointer transition-colors ${
                activeConvId === conv.id
                  ? 'bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800'
                  : 'hover:bg-slate-100/80 dark:hover:bg-slate-800/60 border border-transparent'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                  {conv.title}
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {conv.subject} • {conv.learning_level}
                </div>
              </div>
              <button
                type="button"
                aria-label="Delete conversation"
                onClick={(e) => handleDeleteConversation(conv.id, e)}
                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="grid xl:grid-cols-12 gap-5 h-[calc(100vh-8.5rem)] min-h-[540px]">
      {/* Chat History Sidebar (Desktop) */}
      <aside className="hidden xl:flex xl:col-span-3 flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        {historyPanel}
      </aside>

      {/* Mobile History Drawer */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setHistoryOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white dark:bg-slate-900 h-full z-10 border-l border-slate-200 dark:border-slate-800">
            {historyPanel}
          </div>
        </div>
      )}

      {/* Main Chat Container */}
      <section className="xl:col-span-9 flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        {/* Controls Bar */}
        <div className="px-4 py-3 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-900/80">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Subject:</span>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center gap-1 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-0.5">
              {LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevel(lvl)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    level === lvl
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="xl:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <History className="w-3.5 h-3.5" />
              <span>History</span>
            </button>

            <button
              type="button"
              onClick={handleNewConversation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearConversation}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-900 cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 && !loading ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto py-8 space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-violet-600/25">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-xl font-bold">
                  Ask Your {subject} AI Tutor
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Adapted for <strong className="text-violet-600 dark:text-violet-400">{level}</strong>{' '}
                  learners. Ask concepts, formulas, code explanations, or follow-up questions.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 w-full">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-violet-300 dark:hover:border-violet-700 p-3 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isLastModel =
                !isUser &&
                idx === messages.length - 1;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shrink-0 mt-1 shadow-sm">
                      <Bot className="w-4 h-4" />
                    </span>
                  )}

                  <div
                    className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
                      isUser
                        ? 'bg-violet-600 text-white rounded-tr-sm shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 rounded-tl-sm'
                    }`}
                  >
                    {isUser ? (
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <>
                        <MarkdownRenderer content={msg.content} className="text-sm" />
                        <ResponseToolbar
                          content={msg.content}
                          model={msg.model}
                          ttsRate={ttsRate}
                          ttsVoiceName={ttsVoiceName}
                          onRegenerate={isLastModel ? handleRegenerateLast : undefined}
                          regenerating={loading}
                        />
                      </>
                    )}
                  </div>

                  {isUser && (
                    <span className="w-8 h-8 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 mt-1">
                      <User className="w-4 h-4" />
                    </span>
                  )}
                </div>
              );
            })
          )}

          {loading && (
            <div className="flex gap-3 justify-start">
              <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-purple-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </span>
              <div className="rounded-2xl rounded-tl-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 px-4 py-3 flex items-center gap-2">
                <span className="typing-dot w-2 h-2 rounded-full bg-violet-500" />
                <span className="typing-dot w-2 h-2 rounded-full bg-violet-500" />
                <span className="typing-dot w-2 h-2 rounded-full bg-violet-500" />
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  EduMate AI is thinking...
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1">{error}</div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 sm:p-4 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
        >
          <div className="flex items-end gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 p-2 focus-within:ring-2 focus-within:ring-violet-500">
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage(input);
                }
              }}
              placeholder={`Ask a ${subject} question (${level})... Press Enter to send, Shift+Enter for new line`}
              className="flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm focus:outline-none max-h-36"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Send message"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-45 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
