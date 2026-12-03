import { GoogleGenAI, type Content, type Part } from '@google/genai';
import { config, isApiKeyConfigured } from '../config.js';

export const EDUMATE_SYSTEM_INSTRUCTION = `You are EduMate AI, a friendly, professional, and knowledgeable education assistant.

Your goal is to help students learn, understand, practice, and improve their academic skills.

Explain difficult concepts in simple language. Adapt your explanations to the student's selected learning level.

When solving educational problems, explain the reasoning and steps clearly.

Use examples where appropriate.

Structure your answers with headings, bullet points, formulas, and examples when helpful.

Do not invent facts, sources, or academic references. If you are uncertain, state that clearly.

Encourage independent thinking and learning.

Be respectful, patient, helpful, and educational.

Avoid unnecessary complicated language when a simple explanation is sufficient.`;

export class GeminiServiceError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface VerifiedModelInfo {
  name: string;
  displayName: string;
  supportedActions: string[];
  inputTokenLimit?: number;
  outputTokenLimit?: number;
}

interface ModelVerificationState {
  checkedAt: number;
  configuredModel: string;
  activeModel: string;
  verified: boolean;
  availableModels: VerifiedModelInfo[];
  warning?: string;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';
let verificationCache: ModelVerificationState | null = null;
const VERIFICATION_TTL_MS = 10 * 60 * 1000;

function getClient(): GoogleGenAI {
  if (!isApiKeyConfigured()) {
    throw new GeminiServiceError(
      'Google Gemini API key is not configured. Add GEMINI_API_KEY to your .env file on the server and restart.',
      503,
      'API_KEY_MISSING'
    );
  }

  if (!cachedClient || cachedApiKey !== config.geminiApiKey) {
    cachedClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
    cachedApiKey = config.geminiApiKey;
    verificationCache = null;
  }

  return cachedClient;
}

function normalizeModelId(rawName: string): string {
  return rawName.replace(/^models\//, '').trim();
}

function supportsGenerateContent(actions?: string[]): boolean {
  if (!actions || actions.length === 0) return true;
  return actions.includes('generateContent');
}

export async function verifyAndListModels(forceRefresh = false): Promise<ModelVerificationState> {
  if (!isApiKeyConfigured()) {
    return {
      checkedAt: Date.now(),
      configuredModel: config.geminiModel,
      activeModel: config.geminiModel,
      verified: false,
      availableModels: [],
      warning: 'GEMINI_API_KEY is not configured in .env.',
    };
  }

  if (!forceRefresh && verificationCache && Date.now() - verificationCache.checkedAt < VERIFICATION_TTL_MS) {
    return verificationCache;
  }

  const ai = getClient();
  const availableModels: VerifiedModelInfo[] = [];

  try {
    const pager = await ai.models.list({ config: { pageSize: 50 } });
    for await (const model of pager) {
      const id = normalizeModelId(model.name || '');
      if (!id) continue;
      const actions = model.supportedActions || [];
      if (id.includes('gemini') && supportsGenerateContent(actions)) {
        availableModels.push({
          name: id,
          displayName: model.displayName || id,
          supportedActions: actions,
          inputTokenLimit: model.inputTokenLimit,
          outputTokenLimit: model.outputTokenLimit,
        });
      }
    }

    const configuredId = normalizeModelId(config.geminiModel);
    const hasConfigured = availableModels.some((m) => m.name === configuredId);

    let activeModel = configuredId;
    let verified = hasConfigured;
    let warning: string | undefined;

    if (!hasConfigured && availableModels.length > 0) {
      const fallbackMatch = config.geminiFallbackModels
        .map(normalizeModelId)
        .find((fb) => availableModels.some((m) => m.name === fb));

      const autoFlash = availableModels.find((m) => m.name.includes('flash')) || availableModels[0];
      const chosen = fallbackMatch || autoFlash?.name;

      if (chosen) {
        activeModel = chosen;
        verified = true;
        warning = `Configured GEMINI_MODEL "${configuredId}" was not found in available models. Using verified compatible model "${chosen}".`;
      }
    }

    verificationCache = {
      checkedAt: Date.now(),
      configuredModel: configuredId,
      activeModel,
      verified,
      availableModels,
      warning,
    };

    return verificationCache;
  } catch (err) {
    const mapped = mapGeminiError(err);
    return {
      checkedAt: Date.now(),
      configuredModel: config.geminiModel,
      activeModel: config.geminiModel,
      verified: false,
      availableModels: [],
      warning: mapped.message,
    };
  }
}

export function mapGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const anyErr = err as { status?: number; message?: string; code?: string };
  const status = typeof anyErr?.status === 'number' ? anyErr.status : 500;
  const rawMessage = anyErr?.message || 'An unexpected error occurred while communicating with Gemini.';
  const lower = rawMessage.toLowerCase();

  if (status === 401 || status === 403 || lower.includes('api key') || lower.includes('permission denied')) {
    return new GeminiServiceError(
      'Invalid or unauthorized Gemini API key. Please verify GEMINI_API_KEY in your .env file.',
      401,
      'INVALID_API_KEY'
    );
  }

  if (status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted')) {
    return new GeminiServiceError(
      'Gemini API rate limit or quota reached. Please wait a moment and try again.',
      429,
      'RATE_LIMIT'
    );
  }

  if (status === 404 || lower.includes('not found') || lower.includes('is not supported')) {
    return new GeminiServiceError(
      `Configured Gemini model "${config.geminiModel}" is unavailable or unsupported. Check GEMINI_MODEL in .env.`,
      404,
      'MODEL_NOT_FOUND'
    );
  }

  if (status === 503 || status === 500 || lower.includes('unavailable') || lower.includes('overloaded')) {
    return new GeminiServiceError(
      'Gemini AI service is temporarily busy. Please try again in a few seconds.',
      503,
      'SERVICE_UNAVAILABLE'
    );
  }

  if (lower.includes('safety') || lower.includes('blocked')) {
    return new GeminiServiceError(
      'The request could not be answered because of content safety guidelines. Please rephrase your educational question.',
      400,
      'CONTENT_BLOCKED'
    );
  }

  return new GeminiServiceError(rawMessage, status >= 400 && status < 600 ? status : 500, 'GEMINI_ERROR');
}

export interface GenerateOptions {
  contents: string | Content[] | Part[];
  extraInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  responseMimeType?: string;
  responseJsonSchema?: unknown;
}

export interface GenerateResult {
  text: string;
  model: string;
}

export async function generateWithGemini(options: GenerateOptions): Promise<GenerateResult> {
  const ai = getClient();
  const state = await verifyAndListModels();

  const candidateModels = Array.from(
    new Set(
      [
        state.activeModel,
        config.geminiModel,
        ...config.geminiFallbackModels,
      ]
        .map(normalizeModelId)
        .filter(Boolean)
    )
  );

  const systemInstruction = options.extraInstruction
    ? `${EDUMATE_SYSTEM_INSTRUCTION}\n\n${options.extraInstruction}`
    : EDUMATE_SYSTEM_INSTRUCTION;

  let lastError: GeminiServiceError | null = null;

  for (const model of candidateModels) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: options.contents,
        config: {
          systemInstruction,
          temperature: options.temperature ?? 0.6,
          maxOutputTokens: options.maxOutputTokens ?? 4096,
          ...(options.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
          ...(options.responseJsonSchema ? { responseJsonSchema: options.responseJsonSchema } : {}),
        },
      });

      const text = response.text?.trim();
      if (!text) {
        const finishReason = response.candidates?.[0]?.finishReason;
        if (finishReason === 'SAFETY' || finishReason === 'PROHIBITED_CONTENT') {
          throw new GeminiServiceError(
            'The response was blocked by safety filters. Try rephrasing your academic prompt.',
            400,
            'CONTENT_BLOCKED'
          );
        }
        throw new GeminiServiceError('Gemini returned an empty response. Please try again.', 502, 'EMPTY_RESPONSE');
      }

      return { text, model };
    } catch (err) {
      const mapped = mapGeminiError(err);
      lastError = mapped;

      // Only try fallback model on model-not-found, rate-limit, or temporary unavailability
      if (
        mapped.code === 'MODEL_NOT_FOUND' ||
        mapped.code === 'RATE_LIMIT' ||
        mapped.code === 'SERVICE_UNAVAILABLE'
      ) {
        continue;
      }

      throw mapped;
    }
  }

  throw lastError ?? new GeminiServiceError('Unable to reach any compatible Gemini model.', 503, 'GEMINI_UNAVAILABLE');
}
