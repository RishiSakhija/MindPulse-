/**
 * MindPulse Core Type Definitions
 * Strict TypeScript interfaces for the AI-powered brain-training dashboard
 */

/**
 * Represents a mental model extracted from content
 */
export interface MentalModel {
  id: string;
  name: string;
  description: string;
  category: 'decision-making' | 'learning' | 'productivity' | 'creativity' | 'systems-thinking' | 'psychology';
  applicability: string[];
  sourceReference: string;
  confidenceScore: number; // 0-1
}

/**
 * Represents a quiz question for active recall
 */
export interface QuizQuestion {
  id: string;
  type: 'multiple-choice' | 'true-false' | 'short-answer';
  question: string;
  options?: string[]; // For multiple-choice
  correctAnswer: string | string[];
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  linkedMentalModelIds: string[];
  timestampInVideo?: number; // seconds
}

/**
 * Represents a 3D flip flashcard for spaced repetition
 */
export interface Flashcard {
  id: string;
  front: string; // Question / Prompt
  back: string; // Answer / Explanation
  tags: string[];
  mentalModelIds: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  nextReviewAt: string; // ISO 8601 date string
  reviewCount: number;
  easeFactor: number; // SM-2 algorithm ease factor
  intervalDays: number;
  lastReviewedAt?: string; // ISO 8601 date string
}

/**
 * Represents a 5-minute action challenge
 */
export interface ActionChallenge {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number; // Always 5
  category: 'apply' | 'reflect' | 'experiment' | 'teach';
  linkedMentalModelIds: string[];
  completionCriteria: string[];
}

/**
 * Complete analysis result from Gemini 2.5 Flash
 */
export interface MindPulseAnalysis {
  episodeId: string;
  videoId: string;
  videoTitle: string;
  videoUrl: string;
  channelName: string;
  publishedAt: string; // ISO 8601
  durationSeconds: number;
  processedAt: string; // ISO 8601
  executiveHook: string; // 2-3 sentence executive summary
  keyTakeaways: string[]; // 5-7 bullet points
  mentalModels: MentalModel[];
  quizQuestions: QuizQuestion[];
  flashcards: Flashcard[];
  actionChallenges: ActionChallenge[];
  transcriptSegments: TranscriptSegment[];
  processingMetadata: ProcessingMetadata;
}

/**
 * Transcript segment with timing information
 */
export interface TranscriptSegment {
  id: string;
  text: string;
  startTime: number; // seconds
  endTime: number; // seconds
  speaker?: string;
}

/**
 * Metadata about the processing pipeline
 */
export interface ProcessingMetadata {
  modelUsed: string; // e.g., "gemini-2.5-flash"
  processingTimeMs: number;
  transcriptSource: 'youtube-transcript-api' | 'manual' | 'whisper';
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  version: string; // Schema version for migrations
}

/**
 * Saved episode in the local library (IndexedDB/localStorage)
 */
export interface SavedEpisode {
  id: string;
  analysis: MindPulseAnalysis;
  userProgress: UserProgress;
  savedAt: string; // ISO 8601
  lastAccessedAt: string; // ISO 8601
  tags: string[];
  isFavorite: boolean;
  customNotes?: string;
}

/**
 * User's learning progress for an episode
 */
export interface UserProgress {
  quizAttempts: QuizAttempt[];
  flashcardReviews: FlashcardReview[];
  challengesCompleted: string[]; // ActionChallenge IDs
  totalTimeSpentMinutes: number;
  masteryScore: number; // 0-100
}

/**
 * Record of a quiz attempt
 */
export interface QuizAttempt {
  id: string;
  questionId: string;
  userAnswer: string | string[];
  isCorrect: boolean;
  attemptedAt: string; // ISO 8601
  timeSpentSeconds: number;
}

/**
 * Record of a flashcard review (SM-2 algorithm)
 */
export interface FlashcardReview {
  id: string;
  flashcardId: string;
  quality: number; // 0-5 SM-2 quality rating
  reviewedAt: string; // ISO 8601
  nextReviewAt: string; // ISO 8601
  easeFactor: number;
  intervalDays: number;
}

/**
 * API Request/Response types
 */
export interface ProcessVideoRequest {
  youtubeUrl: string;
  options?: {
    includeTranscript?: boolean;
    maxMentalModels?: number;
    maxQuizQuestions?: number;
    maxFlashcards?: number;
    maxActionChallenges?: number;
  };
}

export interface ProcessVideoResponse {
  success: boolean;
  data?: MindPulseAnalysis;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export interface SaveEpisodeRequest {
  analysis: MindPulseAnalysis;
  tags?: string[];
  customNotes?: string;
}

export interface SaveEpisodeResponse {
  success: boolean;
  data?: SavedEpisode;
  error?: {
    code: string;
    message: string;
  };
}

export interface GetLibraryResponse {
  success: boolean;
  data?: SavedEpisode[];
  error?: {
    code: string;
    message: string;
  };
}

/**
 * UI State types
 */
export type ProcessingStatus = 'idle' | 'fetching-transcript' | 'analyzing' | 'generating-output' | 'complete' | 'error';

export interface ProcessingState {
  status: ProcessingStatus;
  progress: number; // 0-100
  currentStep: string;
  error?: string;
}

/**
 * YouTube video metadata
 */
export interface YouTubeVideoMetadata {
  videoId: string;
  title: string;
  description: string;
  channelName: string;
  channelId: string;
  publishedAt: string; // ISO 8601
  durationSeconds: number;
  thumbnailUrl: string;
  tags: string[];
  viewCount: number;
  likeCount: number;
}

/**
 * Configuration constants
 */
export const MIND_PULSE_CONFIG = {
  MAX_MENTAL_MODELS: 8,
  MAX_QUIZ_QUESTIONS: 10,
  MAX_FLASHCARDS: 15,
  MAX_ACTION_CHALLENGES: 5,
  DEFAULT_QUIZ_QUESTIONS: 7,
  DEFAULT_FLASHCARDS: 10,
  DEFAULT_ACTION_CHALLENGES: 3,
  FLASHCARD_INITIAL_EASE_FACTOR: 2.5,
  FLASHCARD_MIN_EASE_FACTOR: 1.3,
  MASTERY_THRESHOLD: 80,
} as const;