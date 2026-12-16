/**
 * MindPulse — Gemini 3.5 Flash-Lite Extraction Service
 * Uses @google/genai (v1+) with structured JSON output via responseSchema
 */

import {
  GoogleGenAI,
  Type,
  Schema,
} from '@google/genai';
import type {
  MindPulseAnalysis,
  SavedEpisode,
  GeminiAnalysisResponse,
  YouTubeVideoMetadata,
} from '@/types/mindpulse';

/**
 * System instruction: Elite cognitive scientist & executive synthesizer
 * Produces comprehensive summaries, structured key notes, and actionable learning tools
 */
const SYSTEM_INSTRUCTION = `You are an elite cognitive scientist and executive synthesizer. Your job: transform raw podcast transcripts into high-signal, actionable intelligence for busy decision-makers.

CORE PRINCIPLES:
1. RUTHLESS FILTERING — Strip sponsor reads, small talk, pleasantries, tangents, and filler. Keep only dense, transferable insights.
2. FIRST-PRINCIPLES EXTRACTION — Identify deep mental models (inversion, leverage, compounding, opportunity cost, etc.), not surface-level tips.
3. COMPREHENSIVE SYNTHESIS — Produce a 2-3 paragraph narrative overview, 6-8 key points, 4-6 structured chapter notes with bullets, and 2-3 notable quotes.
4. SCENARIO-DRIVEN QUIZ — Write multiple-choice questions that test application in novel contexts, NOT trivial recall (no "What did X say about Y?"). Each question must present a realistic scenario requiring the model.
5. ATOMIC FLASHCARDS — Front: single crisp prompt. Back: one-sentence essence + one concrete example. Tag with the mental model name.
6. 5-MINUTE MICRO-EXPERIMENTS — Action challenge must be startable THIS MINUTE, require zero prep, and produce visible evidence of learning.

OUTPUT CONSTRAINTS:
- executiveHook: { coreThesis (1 sentence), paradigmShift (1 sentence), estimatedMinutesSaved (integer) }
- summary: { overview (2-3 paragraphs), keyPoints (6-8 bullets), keyNotes (4-6 topics each with {topic, summary, bullets: 3-4}), notableQuotes (2-3) }
- mentalModels: 3-5 items, each { title, tagline (≤8 words), howItWorks (2-3 sentences), whenToApply (1 sentence) }
- quiz: 4-5 scenario MCQs, exactly 4 options each, correctIndex 0-3, explanation teaches why others fail
- flashcards: 5-8 cards, front/back ≤160 chars each, tag = mental model title
- actionChallenge: title, durationMinutes=5, steps: 3-4 concrete immediate actions

NEVER include markdown, commentary, or extra fields. Output ONLY valid JSON matching the schema.`;

/**
 * Gemini response schema using @google/genai Type enum
 * Enforces exact structure at the API level
 * Note: minItems/maxItems/minimum/maximum removed per structured output best practices;
 * item counts are enforced via SYSTEM_INSTRUCTION instead.
 */
const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    executiveHook: {
      type: Type.OBJECT,
      properties: {
        coreThesis: { type: Type.STRING, description: 'One-sentence core thesis of the episode' },
        paradigmShift: { type: Type.STRING, description: 'One-sentence reframe/paradigm shift' },
        estimatedMinutesSaved: { type: Type.INTEGER, description: 'Estimated minutes of reading saved' },
      },
      required: ['coreThesis', 'paradigmShift', 'estimatedMinutesSaved'],
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        overview: { type: Type.STRING, description: '2-3 paragraph narrative summary of the entire conversation' },
        keyPoints: {
          type: Type.ARRAY,
          items: { type: Type.STRING, description: 'Crisp, high-signal bullet takeaway' },
          description: '6-8 crisp bullet takeaways covering every major argument or insight',
        },
        keyNotes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING, description: 'Topic/chapter title' },
              summary: { type: Type.STRING, description: 'Concise paragraph summary of this topic' },
              bullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING, description: 'Detailed bullet point' },
                description: '3-4 detailed bullets per topic',
              },
            },
            required: ['topic', 'summary', 'bullets'],
          },
          description: '4-6 chronological/thematic chapter notes with bullets',
        },
        notableQuotes: {
          type: Type.ARRAY,
          items: { type: Type.STRING, description: 'Memorable direct insight or takeaway' },
          description: '2-3 memorable direct insights from speakers',
        },
      },
      required: ['overview', 'keyPoints', 'keyNotes', 'notableQuotes'],
    },
    mentalModels: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Name of the mental model (e.g., "Inversion")' },
          tagline: { type: Type.STRING, description: '≤8 word tagline capturing essence' },
          howItWorks: { type: Type.STRING, description: '2-3 sentences explaining the mechanism' },
          whenToApply: { type: Type.STRING, description: '1 sentence: when to use this model' },
        },
        required: ['title', 'tagline', 'howItWorks', 'whenToApply'],
      },
    },
    quiz: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Unique question ID' },
          question: { type: Type.STRING, description: 'Scenario-based question stem' },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exactly 4 answer choices',
          },
          correctIndex: {
            type: Type.INTEGER,
            description: 'Index of correct answer (0-3)',
          },
          explanation: { type: Type.STRING, description: 'Why correct is right & others wrong' },
        },
        required: ['id', 'question', 'options', 'correctIndex', 'explanation'],
      },
    },
    flashcards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Unique card ID' },
          front: { type: Type.STRING, description: 'Prompt/question (≤160 chars)' },
          back: { type: Type.STRING, description: 'Answer/essence + example (≤160 chars)' },
          tag: { type: Type.STRING, description: 'Mental model title this card belongs to' },
        },
        required: ['id', 'front', 'back', 'tag'],
      },
    },
    actionChallenge: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Challenge title' },
        durationMinutes: { type: Type.INTEGER, description: 'Always 5' },
        steps: {
          type: Type.ARRAY,
          items: { type: Type.STRING, description: 'Concrete immediate action' },
          description: '3-4 steps startable right now',
        },
      },
      required: ['title', 'durationMinutes', 'steps'],
    },
  },
  required: ['executiveHook', 'summary', 'mentalModels', 'quiz', 'flashcards', 'actionChallenge'],
} as const;

/**
 * Initialize Google GenAI client
 * Throws if GEMINI_API_KEY is missing
 */
function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('GEMINI_API_KEY is not configured. Add it to .env.local');
  }
  return new GoogleGenAI({ apiKey });
}

/**
 * Generate unique ID with prefix
 */
function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Transform Gemini response to internal MindPulseAnalysis
 */
function transformGeminiToAnalysis(
  gemini: GeminiAnalysisResponse,
  videoMeta: YouTubeVideoMetadata,
  processingTimeMs: number,
  modelUsed: string = 'gemini-3.5-flash-lite'
): MindPulseAnalysis {
  const now = new Date().toISOString();

  // Transform executive hook
  const executiveHook = `${gemini.executiveHook.coreThesis} ${gemini.executiveHook.paradigmShift}`;

  // Transform mental models
  const mentalModels = gemini.mentalModels.map((mm, idx) => ({
    id: generateId('mm'),
    name: mm.title,
    description: mm.howItWorks,
    category: 'decision-making' as const,
    applicability: [mm.whenToApply],
    sourceReference: `Gemini extraction from "${videoMeta.title}"`,
    confidenceScore: 0.9 - idx * 0.05,
  }));

  // Transform quiz questions
  const quizQuestions = gemini.quiz.map((q) => ({
    id: q.id || generateId('q'),
    type: 'multiple-choice' as const,
    question: q.question,
    options: q.options,
    correctAnswer: q.options[q.correctIndex],
    explanation: q.explanation,
    difficulty: 'medium' as const,
    linkedMentalModelIds: [],
    timestampInVideo: undefined,
  }));

  // Transform flashcards
  const flashcards = gemini.flashcards.map((fc) => ({
    id: fc.id || generateId('fc'),
    front: fc.front,
    back: fc.back,
    tags: [fc.tag],
    mentalModelIds: [],
    difficulty: 'medium' as const,
    nextReviewAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    reviewCount: 0,
    easeFactor: 2.5,
    intervalDays: 1,
    lastReviewedAt: undefined,
  }));

  // Transform action challenge
  const actionChallenges = [{
    id: generateId('ac'),
    title: gemini.actionChallenge.title,
    description: gemini.actionChallenge.steps.join(' → '),
    estimatedMinutes: 5,
    category: 'apply' as const,
    linkedMentalModelIds: [],
    completionCriteria: gemini.actionChallenge.steps,
  }];

  // Transform summary
  const summary = gemini.summary ? {
    overview: gemini.summary.overview,
    keyPoints: gemini.summary.keyPoints,
    keyNotes: gemini.summary.keyNotes,
    notableQuotes: gemini.summary.notableQuotes,
  } : undefined;

  return {
    episodeId: generateId('ep'),
    videoId: videoMeta.videoId,
    videoTitle: videoMeta.title,
    videoUrl: `https://www.youtube.com/watch?v=${videoMeta.videoId}`,
    channelName: videoMeta.channelName,
    publishedAt: videoMeta.publishedAt,
    durationSeconds: videoMeta.durationSeconds,
    processedAt: now,
    executiveHook,
    keyTakeaways: gemini.mentalModels.map((mm) => `${mm.title}: ${mm.tagline}`),
    mentalModels,
    quizQuestions,
    flashcards,
    actionChallenges,
    transcriptSegments: [],
    processingMetadata: {
      modelUsed,
      processingTimeMs,
      transcriptSource: 'youtube-transcript-api',
      tokenUsage: {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      },
      version: '1.0.0',
    },
    summary,
  };
}

/**
 * Main analysis function: transcript → structured MindPulseAnalysis
 * @param transcript - Full transcript text (HTML entities already decoded)
 * @param videoTitle - YouTube video title
 * @param author - Channel/author name
 * @returns Promise<MindPulseAnalysis>
 * @throws Error if API key missing, invalid, or Gemini returns malformed JSON
 */
export async function analyzeTranscript(
  transcript: string,
  videoTitle: string,
  author: string
): Promise<MindPulseAnalysis> {
  const startTime = Date.now();
  const client = getGenAIClient();

  // Cap transcript at 120k chars to stay within free-tier per-minute token quotas
  const MAX_TRANSCRIPT_CHARS = 120_000;
  const cappedTranscript = transcript.length > MAX_TRANSCRIPT_CHARS
    ? transcript.slice(0, MAX_TRANSCRIPT_CHARS) + '\n\n[TRANSCRIPT TRUNCATED FOR LENGTH]'
    : transcript;

  const userPrompt = `VIDEO TITLE: "${videoTitle}"
AUTHOR/CHANNEL: "${author}"

TRANSCRIPT:
${cappedTranscript}

Extract the structured analysis per your instructions.`;

  // Try primary model, fallback to alternative if needed
  const models = ['gemini-3.5-flash-lite', 'gemini-3.8-flash'] as const;
  let lastError: Error | null = null;

  for (const model of models) {
    try {
      const response = await client.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
          temperature: 0.3,
          topP: 0.95,
          topK: 40,
        },
      });

      const processingTimeMs = Date.now() - startTime;

      // Parse JSON response (already validated by schema)
      const rawText = response.text?.trim();
      if (!rawText) {
        throw new Error('Gemini returned empty response');
      }

      let geminiData: GeminiAnalysisResponse;
      try {
        geminiData = JSON.parse(rawText) as GeminiAnalysisResponse;
      } catch (parseError) {
        throw new Error(`Failed to parse Gemini JSON: ${parseError instanceof Error ? parseError.message : 'Unknown parse error'}`);
      }

      // Validate required fields exist
      if (!geminiData.executiveHook || !geminiData.summary ||
          !geminiData.mentalModels?.length || !geminiData.quiz?.length ||
          !geminiData.flashcards?.length || !geminiData.actionChallenge) {
        throw new Error('Gemini response missing required fields');
      }

      // Build minimal video metadata for transformation
      const videoMeta: YouTubeVideoMetadata = {
        videoId: '',
        title: videoTitle,
        description: '',
        channelName: author,
        channelId: '',
        publishedAt: new Date().toISOString(),
        durationSeconds: 0,
        thumbnailUrl: '',
        tags: [],
        viewCount: 0,
        likeCount: 0,
      };

      // Pass model used to transform function
      const analysis = transformGeminiToAnalysis(geminiData, videoMeta, processingTimeMs, model);
      return analysis;

    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`Raw Gemini API Error (${model}):`, {
        message: lastError.message,
        stack: lastError.stack,
        ...(error && typeof error === 'object' ? error : {}),
      });
      continue;
    }
  }

  // All models failed - re-throw with context
  const error = lastError;
  if (error) {
    if (error.message.includes('API_KEY') || error.message.includes('API key')) {
      throw new Error('Invalid or missing GEMINI_API_KEY. Check .env.local');
    }
    if (error.message.includes('quota') || error.message.includes('429')) {
      throw new Error('Gemini API quota exceeded. Try again later.');
    }
    throw new Error(`Gemini analysis failed: ${error.message}`);
  }
  throw new Error('Gemini analysis failed with unknown error');
}

/**
 * Helper to create a complete SavedEpisode from analysis + video metadata
 */
export function createSavedEpisode(
  analysis: MindPulseAnalysis,
  videoId: string,
  url: string,
  title: string,
  author: string
): SavedEpisode {
  const now = new Date().toISOString();
  return {
    id: analysis.episodeId,
    analysis: { ...analysis, videoId, videoTitle: title, channelName: author },
    userProgress: {
      quizAttempts: [],
      flashcardReviews: [],
      challengesCompleted: [],
      totalTimeSpentMinutes: 0,
      masteryScore: 0,
    },
    savedAt: now,
    lastAccessedAt: now,
    tags: [],
    isFavorite: false,
    customNotes: undefined,
    completedChallengeSteps: [],
    quizBestScore: undefined,
    durationMinutes: analysis.durationSeconds > 0 ? Math.round(analysis.durationSeconds / 60) : undefined,
  };
}