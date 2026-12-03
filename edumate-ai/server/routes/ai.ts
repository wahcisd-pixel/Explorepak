import { Router, type Request, type Response, type NextFunction } from 'express';
import multer from 'multer';
import { z } from 'zod';
import type { Content, Part } from '@google/genai';
import { db, logActivity, makeId, nowIso } from '../db.js';
import { generateWithGemini, GeminiServiceError } from '../services/gemini.js';

export const aiRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
  },
});

const ALLOWED_IMAGE_OR_PDF_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

const TEXT_EXTENSIONS = new Set([
  '.txt',
  '.md',
  '.csv',
  '.json',
  '.js',
  '.ts',
  '.tsx',
  '.jsx',
  '.py',
  '.java',
  '.c',
  '.cpp',
  '.html',
  '.css',
  '.sql',
]);

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next);
  };
}

function sendValidationError(res: Response, parsed: z.SafeParseError<unknown>) {
  res.status(400).json({
    error: parsed.error.issues.map((i) => i.message).join('; '),
    code: 'VALIDATION_ERROR',
  });
}

// 1. AI Tutor Chat
const tutorSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1, 'Please enter a question or message.').max(12000),
  subject: z.string().trim().min(1).max(80).default('General'),
  learningLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Intermediate'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        content: z.string(),
      })
    )
    .max(30)
    .optional(),
  regenerate: z.boolean().optional(),
});

aiRouter.post(
  '/tutor',
  asyncHandler(async (req, res) => {
    const parsed = tutorSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { conversationId, message, subject, learningLevel, history = [], regenerate } = parsed.data;

    const contents: Content[] = history
      .filter((h) => h.content.trim().length > 0)
      .map((h) => ({
        role: h.role,
        parts: [{ text: h.content }],
      }));

    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    const extraInstruction = `Active Subject: ${subject}
Student Learning Level: ${learningLevel}
Instructions:
- Tailor explanations, vocabulary, and depth specifically to the ${learningLevel} level.
- For practice problems, provide step-by-step reasoning and explain mathematical formulas clearly.
- Include concrete examples, definitions where helpful, and finish with a short check-for-understanding question or next-step invitation so the student builds real mastery rather than memorizing.`;

    const result = await generateWithGemini({
      contents,
      extraInstruction,
      temperature: 0.65,
    });

    let activeConversationId = conversationId;
    const timestamp = nowIso();

    if (activeConversationId) {
      const existing = db
        .prepare('SELECT id FROM conversations WHERE id = ?')
        .get(activeConversationId) as { id: string } | undefined;

      if (!existing) {
        db.prepare(
          `INSERT INTO conversations (id, title, subject, learning_level, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(activeConversationId, message.slice(0, 60), subject, learningLevel, timestamp, timestamp);
      } else {
        db.prepare(
          `UPDATE conversations SET subject = ?, learning_level = ?, updated_at = ? WHERE id = ?`
        ).run(subject, learningLevel, timestamp, activeConversationId);
      }
    } else {
      activeConversationId = makeId();
      db.prepare(
        `INSERT INTO conversations (id, title, subject, learning_level, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(activeConversationId, message.slice(0, 60), subject, learningLevel, timestamp, timestamp);
    }

    if (!regenerate) {
      db.prepare(
        `INSERT INTO messages (id, conversation_id, role, content, model, created_at)
         VALUES (?, ?, 'user', ?, NULL, ?)`
      ).run(makeId(), activeConversationId, message, timestamp);
    }

    const assistantMsgId = makeId();
    db.prepare(
      `INSERT INTO messages (id, conversation_id, role, content, model, created_at)
       VALUES (?, ?, 'model', ?, ?, ?)`
    ).run(assistantMsgId, activeConversationId, result.text, result.model, nowIso());

    logActivity('AI Tutor', `${subject} (${learningLevel})`, message.slice(0, 140), {
      conversationId: activeConversationId,
    });

    res.json({
      conversationId: activeConversationId,
      messageId: assistantMsgId,
      reply: result.text,
      model: result.model,
    });
  })
);

// 2. Homework Helper (supports multipart file upload)
const homeworkSchema = z.object({
  question: z.string().trim().max(12000).optional().default(''),
  pastedText: z.string().trim().max(25000).optional().default(''),
  subject: z.string().trim().max(80).optional().default('General'),
  learningLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Intermediate'),
});

aiRouter.post(
  '/homework',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const parsed = homeworkSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { question, pastedText, subject, learningLevel } = parsed.data;
    const file = req.file;

    if (!question && !pastedText && !file) {
      throw new GeminiServiceError(
        'Please enter a homework question, paste text, or upload a supported image/document.',
        400,
        'VALIDATION_ERROR'
      );
    }

    const parts: Part[] = [];
    let promptText = `Subject: ${subject}\nStudent Level: ${learningLevel}\n\n`;
    if (question) {
      promptText += `Homework Question:\n${question}\n\n`;
    }
    if (pastedText) {
      promptText += `Additional Pasted Material / Context:\n${pastedText}\n\n`;
    }

    if (file) {
      const lowerName = file.originalname.toLowerCase();
      const dotIndex = lowerName.lastIndexOf('.');
      const ext = dotIndex >= 0 ? lowerName.slice(dotIndex) : '';
      const normalizedMime = file.mimetype === 'image/jpg' ? 'image/jpeg' : file.mimetype;

      if (ALLOWED_IMAGE_OR_PDF_MIMES.has(normalizedMime)) {
        parts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: file.buffer.toString('base64'),
          },
        });
        promptText += `Attached file: ${file.originalname} (${normalizedMime}). Please read and analyze the attached file carefully.\n\n`;
      } else if (file.mimetype.startsWith('text/') || TEXT_EXTENSIONS.has(ext)) {
        const extractedText = file.buffer.toString('utf-8').slice(0, 30000);
        promptText += `Attached text file (${file.originalname}):\n\`\`\`\n${extractedText}\n\`\`\`\n\n`;
      } else {
        throw new GeminiServiceError(
          `Unsupported file type "${file.mimetype || ext}". Supported formats: PNG, JPG, WEBP, GIF, PDF, TXT, MD, CSV, JSON, and source code files.`,
          400,
          'UNSUPPORTED_FILE'
        );
      }
    }

    promptText += `Please structure your Homework Helper response clearly with these exact Markdown sections:
1. **Question Analysis** – Identify what is being asked, given information, and constraints.
2. **Core Concepts Used** – Briefly explain the underlying principles, formulas, or rules needed.
3. **Step-by-Step Walkthrough** – Break the problem into clear, numbered, easy-to-follow steps showing the reasoning behind each step.
4. **Final Answer & Verification** – Present the result clearly and show how to double-check it.
5. **Practice Tip** – Offer one encouraging insight or reflection prompt so the student understands the process independently.`;

    parts.unshift({ text: promptText });

    const result = await generateWithGemini({
      contents: parts,
      extraInstruction: `You are acting as EduMate Homework Helper. Focus on teaching the reasoning process step-by-step at a ${learningLevel} level rather than only giving a bare answer.`,
      temperature: 0.4,
    });

    logActivity(
      'Homework Helper',
      question ? question.slice(0, 70) : file?.originalname || 'Homework Problem',
      `${subject} • ${learningLevel} walkthrough`
    );

    res.json({
      explanation: result.text,
      model: result.model,
      fileName: file?.originalname || null,
    });
  })
);

// 3. Explain Any Topic
const explainSchema = z.object({
  topic: z.string().trim().min(2, 'Please enter a topic to explain.').max(300),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
});

aiRouter.post(
  '/explain',
  asyncHandler(async (req, res) => {
    const parsed = explainSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { topic, level } = parsed.data;

    const prompt = `Explain the topic: "${topic}" for a ${level} level student.

Organize your explanation cleanly in Markdown using:
- **Overview & Clear Definition** (appropriate for ${level} level)
- **Key Concepts & How It Works** (with subheadings and bullet points)
- **Real-World Examples & Analogies**
- **Common Misconceptions to Avoid**
- **Quick Summary & Key Takeaways**`;

    const result = await generateWithGemini({
      contents: prompt,
      extraInstruction: `Adapt terminology, mathematical rigor, and depth strictly for a ${level} learner.`,
      temperature: 0.55,
    });

    logActivity('Explain Topic', topic, `${level} level explanation`);

    res.json({
      topic,
      level,
      explanation: result.text,
      model: result.model,
    });
  })
);

// 4. Notes Summarizer
const summarizeSchema = z.object({
  notes: z.string().trim().min(20, 'Please paste at least 20 characters of study material.').max(60000),
  format: z
    .enum([
      'short',
      'detailed',
      'key_points',
      'definitions',
      'revision',
      'headings',
    ])
    .default('short'),
  allowExtraExplanations: z.boolean().optional().default(false),
});

const SUMMARY_FORMAT_INSTRUCTIONS: Record<string, string> = {
  short: 'Create a concise, high-clarity Short Summary capturing the core thesis and essential takeaways in a few brief paragraphs and bullets.',
  detailed: 'Create a comprehensive Detailed Summary preserving nuance, supporting details, relationships, and logical flow with clean headings.',
  key_points: 'Extract and group the most Important Points as prioritized, scannable bullet points.',
  definitions: 'Extract all Key Definitions, terms, and formulas found in the notes in a clean structured list or Markdown table.',
  revision: 'Transform the material into high-yield Exam Revision Notes with quick-recall prompts, key formulas/facts, and memory hooks.',
  headings: 'Reorganize the material under clean Topic-Wise Headings with structured bullet points under each section.',
};

aiRouter.post(
  '/summarize',
  asyncHandler(async (req, res) => {
    const parsed = summarizeSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { notes, format, allowExtraExplanations } = parsed.data;

    const groundingRule = allowExtraExplanations
      ? 'Base your summary on the supplied study material. You may add brief clearly labeled "[Clarifying Note]" explanations only where a concept in the notes needs extra context.'
      : 'STRICT GROUNDING RULE: Summarize and organize ONLY the information explicitly present in the supplied study material below. Do NOT invent facts, outside examples, external definitions, or unstated claims. If a section of the notes is incomplete or ambiguous, reflect that faithfully.';

    const prompt = `${SUMMARY_FORMAT_INSTRUCTIONS[format]}

${groundingRule}

--- SUPPLIED STUDY MATERIAL ---
${notes}
--- END OF MATERIAL ---`;

    const result = await generateWithGemini({
      contents: prompt,
      extraInstruction: groundingRule,
      temperature: allowExtraExplanations ? 0.4 : 0.2,
    });

    logActivity('Notes Summarizer', `${format.replace('_', ' ')} summary`, notes.slice(0, 120));

    res.json({
      summary: result.text,
      format,
      model: result.model,
    });
  })
);

// 5. Quiz Generator (Structured JSON)
const quizSchema = z.object({
  topic: z.string().trim().min(2, 'Please enter a quiz topic.').max(300),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']).default('Medium'),
  numQuestions: z.number().int().min(3).max(15).default(5),
});

const quizResponseSchema = {
  type: 'object',
  properties: {
    title: { type: 'string' },
    topic: { type: 'string' },
    difficulty: { type: 'string' },
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          question: { type: 'string' },
          options: {
            type: 'array',
            items: { type: 'string' },
          },
          correctIndex: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
      },
    },
  },
  required: ['title', 'topic', 'difficulty', 'questions'],
};

const parsedQuizValidator = z.object({
  title: z.string(),
  topic: z.string(),
  difficulty: z.string(),
  questions: z
    .array(
      z.object({
        id: z.number().int(),
        question: z.string(),
        options: z.array(z.string()).min(2).max(6),
        correctIndex: z.number().int().min(0),
        explanation: z.string(),
      })
    )
    .min(1),
});

aiRouter.post(
  '/quiz',
  asyncHandler(async (req, res) => {
    const parsed = quizSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { topic, difficulty, numQuestions } = parsed.data;

    const prompt = `Generate a ${difficulty}-difficulty multiple-choice educational quiz on the topic: "${topic}".
Requirements:
- Generate exactly ${numQuestions} multiple-choice questions.
- Each question must have exactly 4 distinct answer options.
- "correctIndex" must be the 0-based index (0, 1, 2, or 3) of the single correct option.
- "explanation" must clearly explain why the correct answer is right and why common distractors are wrong so a student learns from mistakes.
- Ensure factual accuracy. Do not invent fake facts.`;

    const result = await generateWithGemini({
      contents: prompt,
      temperature: 0.45,
      responseMimeType: 'application/json',
      responseJsonSchema: quizResponseSchema,
    });

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(result.text);
    } catch {
      throw new GeminiServiceError('AI returned malformed quiz data. Please try generating again.', 502, 'PARSE_ERROR');
    }

    const validatedQuiz = parsedQuizValidator.safeParse(rawJson);
    if (!validatedQuiz.success) {
      throw new GeminiServiceError('Generated quiz structure was incomplete. Please try again.', 502, 'PARSE_ERROR');
    }

    // Clamp correctIndex safely within options bounds
    const normalizedQuestions = validatedQuiz.data.questions.map((q, idx) => ({
      id: idx + 1,
      question: q.question,
      options: q.options.slice(0, 4),
      correctIndex: Math.min(Math.max(0, q.correctIndex), Math.max(0, q.options.slice(0, 4).length - 1)),
      explanation: q.explanation,
    }));

    logActivity('Quiz Generator', `${topic} (${difficulty})`, `${normalizedQuestions.length} MCQ questions`);

    res.json({
      quiz: {
        ...validatedQuiz.data,
        questions: normalizedQuestions,
      },
      model: result.model,
    });
  })
);

// 6. AI Writing Assistant
const writingSchema = z.object({
  text: z.string().trim().min(5, 'Please enter text, a draft, or an essay topic.').max(25000),
  mode: z
    .enum([
      'improve_grammar',
      'explain_mistakes',
      'clarity',
      'outline',
      'brainstorm',
      'academic_polish',
      'assignment_guide',
    ])
    .default('improve_grammar'),
  instructions: z.string().trim().max(2000).optional().default(''),
});

const WRITING_MODE_INSTRUCTIONS: Record<string, string> = {
  improve_grammar:
    'Correct grammar, spelling, and punctuation errors in the student text. Provide: (1) the Revised Text, and (2) a concise bulleted list of key corrections made and why.',
  explain_mistakes:
    'Analyze the student text for grammar, syntax, and style mistakes. List each mistake, explain the grammar rule clearly in plain language, and show the corrected sentence.',
  clarity:
    'Rewrite the text for stronger clarity, concise phrasing, and smooth transitions while preserving the student’s original voice and meaning. Explain the main clarity improvements.',
  outline:
    'Create a well-structured academic outline (Thesis/Objective, Introduction, Main Body Sections with supporting points, Conclusion) based on the student’s prompt or draft.',
  brainstorm:
    'Brainstorm 5 thoughtful essay angles, thesis ideas, and supporting arguments/questions to explore for the student’s topic or draft.',
  academic_polish:
    'Elevate the draft to clear, formal academic tone suitable for coursework without unnecessary jargon. Provide the polished version plus brief notes on academic style choices.',
  assignment_guide:
    'Help the student structure and draft a strong academic assignment with learning-focused guidance: key sections to cover, sample topic sentences, argument structure, and a self-review checklist (without fabricating citations).',
};

aiRouter.post(
  '/writing',
  asyncHandler(async (req, res) => {
    const parsed = writingSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { text, mode, instructions } = parsed.data;

    const prompt = `${WRITING_MODE_INSTRUCTIONS[mode]}
${instructions ? `\nAdditional Student Instructions: ${instructions}\n` : ''}
--- STUDENT INPUT ---
${text}
--- END INPUT ---`;

    const result = await generateWithGemini({
      contents: prompt,
      extraInstruction: 'Be encouraging and educational. Explain writing improvements so the student becomes a stronger writer.',
      temperature: 0.55,
    });

    logActivity('Writing Assistant', mode.replace('_', ' '), text.slice(0, 120));

    res.json({
      result: result.text,
      mode,
      model: result.model,
    });
  })
);

// 7. AI Study Planner (Structured JSON + Persisted)
const plannerSchema = z.object({
  subject: z.string().trim().min(2, 'Please enter a subject.').max(150),
  topics: z.string().trim().min(2, 'Please list the topics to cover.').max(2000),
  examDate: z.string().trim().min(4, 'Please provide an exam or target date.').max(60),
  availability: z.string().trim().min(2, 'Please enter your daily study availability.').max(300),
  goals: z.string().trim().max(1000).optional().default('Build strong conceptual understanding and prepare thoroughly.'),
});

const studyPlanResponseSchema = {
  type: 'object',
  properties: {
    planTitle: { type: 'string' },
    overview: { type: 'string' },
    priorities: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          topic: { type: 'string' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          reason: { type: 'string' },
        },
        required: ['topic', 'priority', 'reason'],
      },
    },
    sessions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          dayLabel: { type: 'string' },
          dateLabel: { type: 'string' },
          focusTopic: { type: 'string' },
          sessionType: { type: 'string', enum: ['Study', 'Revision', 'Practice', 'Break'] },
          durationMinutes: { type: 'integer' },
          priority: { type: 'string', enum: ['High', 'Medium', 'Low'] },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                completed: { type: 'boolean' },
              },
              required: ['id', 'title', 'completed'],
            },
          },
        },
        required: ['id', 'dayLabel', 'dateLabel', 'focusTopic', 'sessionType', 'durationMinutes', 'priority', 'tasks'],
      },
    },
  },
  required: ['planTitle', 'overview', 'priorities', 'sessions'],
};

const parsedPlanValidator = z.object({
  planTitle: z.string(),
  overview: z.string(),
  priorities: z.array(
    z.object({
      topic: z.string(),
      priority: z.enum(['High', 'Medium', 'Low']),
      reason: z.string(),
    })
  ),
  sessions: z.array(
    z.object({
      id: z.string(),
      dayLabel: z.string(),
      dateLabel: z.string(),
      focusTopic: z.string(),
      sessionType: z.enum(['Study', 'Revision', 'Practice', 'Break']),
      durationMinutes: z.number().int(),
      priority: z.enum(['High', 'Medium', 'Low']),
      tasks: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          completed: z.boolean(),
        })
      ),
    })
  ),
});

aiRouter.post(
  '/planner',
  asyncHandler(async (req, res) => {
    const parsed = plannerSchema.safeParse(req.body);
    if (!parsed.success) return sendValidationError(res, parsed);

    const { subject, topics, examDate, availability, goals } = parsed.data;
    const today = new Date().toISOString().slice(0, 10);

    const prompt = `Create a realistic, balanced student study plan starting from ${today} up to the exam/target date ${examDate} (capped at up to 14 organized schedule blocks if the exam is far away, covering every listed topic plus revision cycles).

Student Details:
- Subject: ${subject}
- Topics to Cover: ${topics}
- Exam / Target Date: ${examDate}
- Study Availability: ${availability}
- Student Goals: ${goals}

Requirements:
- Include dedicated Study sessions, spaced Revision sessions, Practice/Mock quiz blocks, and explicit Break/Rest recovery blocks so the schedule is realistic and prevents burnout.
- Assign clear priorities (High, Medium, Low).
- Every task must start with "completed": false and have a unique id.
- Return valid JSON matching the schema.`;

    const result = await generateWithGemini({
      contents: prompt,
      temperature: 0.45,
      responseMimeType: 'application/json',
      responseJsonSchema: studyPlanResponseSchema,
    });

    let rawJson: unknown;
    try {
      rawJson = JSON.parse(result.text);
    } catch {
      throw new GeminiServiceError('AI returned malformed study plan data. Please try again.', 502, 'PARSE_ERROR');
    }

    const validatedPlan = parsedPlanValidator.safeParse(rawJson);
    if (!validatedPlan.success) {
      throw new GeminiServiceError('Generated study plan structure was incomplete. Please try again.', 502, 'PARSE_ERROR');
    }

    // Ensure unique task/session IDs and completed=false defaults
    const cleanPlan = {
      ...validatedPlan.data,
      sessions: validatedPlan.data.sessions.map((s, sIdx) => ({
        ...s,
        id: `session-${sIdx + 1}-${makeId().slice(0, 6)}`,
        tasks: s.tasks.map((t, tIdx) => ({
          id: `task-${sIdx + 1}-${tIdx + 1}-${makeId().slice(0, 6)}`,
          title: t.title,
          completed: false,
        })),
      })),
    };

    const planId = makeId();
    const createdAt = nowIso();
    db.prepare(
      `INSERT INTO study_plans (id, subject, exam_date, goals, plan_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(planId, subject, examDate, goals, JSON.stringify(cleanPlan), createdAt);

    logActivity('Study Planner', `${subject} Study Plan`, `Exam: ${examDate} • ${cleanPlan.sessions.length} sessions`);

    res.json({
      id: planId,
      subject,
      examDate,
      goals,
      plan: cleanPlan,
      createdAt,
      model: result.model,
    });
  })
);
