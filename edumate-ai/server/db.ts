import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

fs.mkdirSync(config.dataDir, { recursive: true });
const dbPath = path.join(config.dataDir, 'edumate.sqlite');

export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT 'General',
    learning_level TEXT NOT NULL DEFAULT 'Intermediate',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'model')),
    content TEXT NOT NULL,
    model TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS activities (
    id TEXT PRIMARY KEY,
    tool TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    metadata_json TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS study_plans (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    exam_date TEXT NOT NULL,
    goals TEXT NOT NULL,
    plan_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    score INTEGER NOT NULL,
    total INTEGER NOT NULL,
    quiz_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

export interface ConversationRow {
  id: string;
  title: string;
  subject: string;
  learning_level: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message?: string | null;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  role: 'user' | 'model';
  content: string;
  model: string | null;
  created_at: string;
}

export interface ActivityRow {
  id: string;
  tool: string;
  title: string;
  summary: string;
  metadata_json: string | null;
  created_at: string;
}

export function makeId(): string {
  return crypto.randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function logActivity(
  tool: string,
  title: string,
  summary: string,
  metadata?: Record<string, unknown>
): ActivityRow {
  const row: ActivityRow = {
    id: makeId(),
    tool,
    title: title.slice(0, 120),
    summary: summary.slice(0, 240),
    metadata_json: metadata ? JSON.stringify(metadata) : null,
    created_at: nowIso(),
  };

  db.prepare(
    `INSERT INTO activities (id, tool, title, summary, metadata_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(row.id, row.tool, row.title, row.summary, row.metadata_json, row.created_at);

  return row;
}
