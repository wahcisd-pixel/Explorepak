import { Router } from 'express';
import { z } from 'zod';
import { db, logActivity, makeId, nowIso, type ConversationRow, type MessageRow } from '../db.js';

export const workspaceRouter = Router();

// Conversations
workspaceRouter.get('/conversations', (req, res) => {
  const search = String(req.query.q || '').trim().toLowerCase();

  const rows = db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
        (SELECT m.content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
       FROM conversations c
       ORDER BY c.updated_at DESC
       LIMIT 100`
    )
    .all() as unknown as ConversationRow[];

  const filtered = search
    ? rows.filter((c) => {
        if (
          c.title.toLowerCase().includes(search) ||
          c.subject.toLowerCase().includes(search) ||
          (c.last_message || '').toLowerCase().includes(search)
        ) {
          return true;
        }
        const matchMsg = db
          .prepare(`SELECT 1 FROM messages WHERE conversation_id = ? AND LOWER(content) LIKE ? LIMIT 1`)
          .get(c.id, `%${search}%`);
        return Boolean(matchMsg);
      })
    : rows;

  res.json({ conversations: filtered });
});

workspaceRouter.post('/conversations', (req, res) => {
  const schema = z.object({
    title: z.string().trim().min(1).max(120).default('New Study Session'),
    subject: z.string().trim().min(1).max(80).default('General'),
    learningLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  });
  const parsed = schema.safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid conversation data' });
    return;
  }

  const id = makeId();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO conversations (id, title, subject, learning_level, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, parsed.data.title, parsed.data.subject, parsed.data.learningLevel, ts, ts);

  res.status(201).json({
    conversation: {
      id,
      title: parsed.data.title,
      subject: parsed.data.subject,
      learning_level: parsed.data.learningLevel,
      created_at: ts,
      updated_at: ts,
      message_count: 0,
      last_message: null,
    },
  });
});

workspaceRouter.get('/conversations/:id', (req, res) => {
  const conversation = db
    .prepare('SELECT * FROM conversations WHERE id = ?')
    .get(req.params.id) as ConversationRow | undefined;

  if (!conversation) {
    res.status(404).json({ error: 'Conversation not found' });
    return;
  }

  const messages = db
    .prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC')
    .all(req.params.id) as unknown as MessageRow[];

  res.json({ conversation, messages });
});

workspaceRouter.delete('/conversations/:id/messages', (req, res) => {
  db.prepare('DELETE FROM messages WHERE conversation_id = ?').run(req.params.id);
  db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(nowIso(), req.params.id);
  res.json({ ok: true });
});

workspaceRouter.delete('/conversations/:id', (req, res) => {
  db.prepare('DELETE FROM conversations WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Recent Activities
workspaceRouter.get('/activity', (_req, res) => {
  const activities = db
    .prepare('SELECT * FROM activities ORDER BY created_at DESC LIMIT 30')
    .all();
  res.json({ activities });
});

workspaceRouter.delete('/activity', (_req, res) => {
  db.prepare('DELETE FROM activities').run();
  res.json({ ok: true });
});

// Saved Study Plans
workspaceRouter.get('/plans', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM study_plans ORDER BY created_at DESC LIMIT 20')
    .all() as Array<{
    id: string;
    subject: string;
    exam_date: string;
    goals: string;
    plan_json: string;
    created_at: string;
  }>;

  const plans = rows.map((r) => ({
    id: r.id,
    subject: r.subject,
    examDate: r.exam_date,
    goals: r.goals,
    plan: JSON.parse(r.plan_json),
    createdAt: r.created_at,
  }));

  res.json({ plans });
});

workspaceRouter.patch('/plans/:id/toggle-task', (req, res) => {
  const schema = z.object({
    taskId: z.string().min(1),
    completed: z.boolean(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid task update payload' });
    return;
  }

  const row = db
    .prepare('SELECT * FROM study_plans WHERE id = ?')
    .get(req.params.id) as { id: string; plan_json: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Study plan not found' });
    return;
  }

  const plan = JSON.parse(row.plan_json) as {
    sessions: Array<{ tasks: Array<{ id: string; completed: boolean }> }>;
  };

  for (const session of plan.sessions) {
    for (const task of session.tasks) {
      if (task.id === parsed.data.taskId) {
        task.completed = parsed.data.completed;
      }
    }
  }

  db.prepare('UPDATE study_plans SET plan_json = ? WHERE id = ?').run(
    JSON.stringify(plan),
    req.params.id
  );

  res.json({ plan });
});

workspaceRouter.delete('/plans/:id', (req, res) => {
  db.prepare('DELETE FROM study_plans WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Quiz Attempts History
workspaceRouter.get('/quizzes', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM quiz_attempts ORDER BY created_at DESC LIMIT 20')
    .all() as Array<{
    id: string;
    topic: string;
    difficulty: string;
    score: number;
    total: number;
    quiz_json: string;
    created_at: string;
  }>;

  res.json({
    attempts: rows.map((r) => ({
      id: r.id,
      topic: r.topic,
      difficulty: r.difficulty,
      score: r.score,
      total: r.total,
      quiz: JSON.parse(r.quiz_json),
      createdAt: r.created_at,
    })),
  });
});

workspaceRouter.post('/quizzes', (req, res) => {
  const schema = z.object({
    topic: z.string().min(1),
    difficulty: z.string().min(1),
    score: z.number().int().min(0),
    total: z.number().int().min(1),
    quiz: z.unknown(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quiz attempt data' });
    return;
  }

  const id = makeId();
  const createdAt = nowIso();
  db.prepare(
    `INSERT INTO quiz_attempts (id, topic, difficulty, score, total, quiz_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    parsed.data.topic,
    parsed.data.difficulty,
    parsed.data.score,
    parsed.data.total,
    JSON.stringify(parsed.data.quiz),
    createdAt
  );

  logActivity(
    'Quiz Completed',
    `${parsed.data.topic} (${parsed.data.difficulty})`,
    `Scored ${parsed.data.score}/${parsed.data.total}`
  );

  res.status(201).json({ id, createdAt });
});
