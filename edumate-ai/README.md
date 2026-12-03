# EduMate AI – Smart Education Helper

A modern, full-stack AI learning platform for students powered by **React + TypeScript**, **Tailwind CSS**, **Node.js + Express**, **SQLite (`node:sqlite`)**, and the official **Google Gemini API (`@google/genai`)**.

## Features

- **Landing Page**: Clean SaaS landing page (`Home`, `Features`, `About`, `Contact`, dark/light toggle, interactive preview, and `Start Learning` CTA).
- **Student Dashboard**: Welcome hub with quick-ask box, quick action cards, popular learning tools, and recent activity feed.
- **AI Tutor**: Multi-turn conversational chat with Subject & Learning Level selectors, Markdown/KaTeX/code blocks, chat history with live search, New/Clear chat, Copy, Text-to-Speech, and Regenerate response.
- **Homework Helper**: Enter questions, paste text, or upload images/PDFs/text files (up to 8 MB) for step-by-step explanations and concept breakdowns.
- **Explain Any Topic**: Beginner, Intermediate, and Advanced topic guides with structured headings, examples, and one-click follow-up in AI Tutor.
- **Notes Summarizer**: Short/detailed summaries, important points, key definitions, exam revision notes, and topic-wise headings with strict source-grounding mode.
- **Quiz Generator**: Custom MCQ quizzes with progress bar, scoring, answer review, AI explanations, and saved attempt history.
- **AI Writing Assistant**: Grammar fixes, rule explanations, sentence clarity, outlines, essay brainstorming, academic tone polish, and assignment coaching.
- **AI Study Planner**: Personalized study schedules with Study, Revision, Practice, and Break blocks, priorities, and persistent task checklists.
- **Settings**: Student profile defaults, Light/Dark mode, Text-to-Speech voice & speed controls, and live Gemini model compatibility verification.

## Prerequisites

- **Node.js 22+** (uses built-in `node:sqlite`)
- A **Google Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

## 1. Install Dependencies

```bash
cd edumate-ai
npm install
```

## 2. Configure the Gemini API Key

Copy `.env.example` to `.env` and add your server-side API key:

```bash
cp .env.example .env
```

Edit `.env`:

```env
GEMINI_API_KEY=your_actual_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
GEMINI_FALLBACK_MODELS=gemini-2.5-flash-lite,gemini-2.0-flash
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
```

> **Security note:** Never expose `GEMINI_API_KEY` in frontend code or commit `.env` to source control. All Gemini calls run securely through the Express backend (`/api/ai/*`), which also verifies model compatibility via `ai.models.list()`.

## 3. Start the Development Server

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend (Express): `http://localhost:3001`

On Windows PowerShell if script execution policy blocks `npm`, use `npm.cmd run dev`.

## 4. Build & Run in Production

```bash
npm run build
NODE_ENV=production npm start
```

Express automatically serves the compiled React frontend from `dist/client` alongside `/api/*`.

## 5. Testing All Features

1. Open `Settings` in the sidebar and click **Verify Model Compatibility** to confirm `GEMINI_API_KEY` is recognized and check the verified active model.
2. **Dashboard**: Enter a question in the large quick-ask box and confirm it launches **AI Tutor** with a streaming-free loading state and formatted answer.
3. **AI Tutor**: Test subject & level switches, Enter-to-send, Markdown/code formatting, Copy, Read Aloud (TTS), Regenerate, Chat History search, New Chat, and Clear Chat.
4. **Homework Helper**: Submit a text problem and test uploading an image/PDF or `.txt` file.
5. **Explain a Topic**: Try `Photosynthesis` or `Computer Networks` at `Beginner` vs `Advanced` levels.
6. **Notes Summarizer**: Paste study text with **Strict source grounding** enabled and switch formats (`Exam Revision Notes`, `Key Definitions`).
7. **Quiz Generator**: Generate a 5-question quiz, submit answers, verify score + explanations, and check **Recent Quiz Attempts**.
8. **Writing Assistant**: Test `Explain Mistakes` and `Generate Outline`.
9. **Study Planner**: Generate a plan with an upcoming exam date and toggle task checkboxes; refresh the page to confirm SQLite persistence.

## 6. Deployment Guide

- **Render / Railway / Fly.io / VPS**:
  1. Set environment variables (`GEMINI_API_KEY`, `GEMINI_MODEL`, `NODE_ENV=production`, `PORT`).
  2. Build command: `npm install && npm run build`
  3. Start command: `npm start`
  4. Mount a persistent volume at `/app/data` (or project `data/`) if you want SQLite chat/plan history preserved across container restarts.
