"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  Target,
  Award,
  Brain,
} from "lucide-react";
import { clsx } from "clsx";
import type { QuizQuestion } from "@/types/mindpulse";

interface ActiveQuizProps {
  questions: QuizQuestion[];
  onComplete?: (score: number, total: number) => void;
  onQuizComplete?: (scorePercentage: number) => void;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;
const OPTION_KEYS = ["1", "2", "3", "4"] as const;

/**
 * Helper to get the correct answer index from options array
 */
function getCorrectIndex(question: QuizQuestion): number {
  if (!question.options || question.options.length === 0) return 0;
  const correct = question.correctAnswer;
  if (Array.isArray(correct)) {
    return question.options.findIndex((opt) => correct.includes(opt));
  }
  return question.options.findIndex((opt) => opt === correct);
}

export function ActiveQuiz({ questions, onComplete, onQuizComplete }: ActiveQuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [score, setScore] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const questionRef = useRef<HTMLDivElement>(null);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const selectedAnswer = selectedAnswers[currentIndex];
  const correctIndex = currentQuestion ? getCorrectIndex(currentQuestion) : 0;
  const isCorrect = selectedAnswer !== undefined && selectedAnswer === correctIndex;
  const accuracy = answeredCount > 0 ? Math.round((score / answeredCount) * 100) : 0;

  // Calculate score when answer is selected
  useEffect(() => {
    if (selectedAnswer !== undefined && !showExplanation && currentQuestion) {
      const newScore = selectedAnswer === correctIndex ? 1 : 0;
      setScore((prev) => prev + newScore);
      setAnsweredCount((prev) => prev + 1);
      setShowExplanation(true);
    }
  }, [selectedAnswer, showExplanation, currentIndex, currentQuestion, correctIndex, selectedAnswers]);

  // Auto-focus question card
  useEffect(() => {
    questionRef.current?.focus();
  }, [currentIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isComplete) return;

      // Number keys 1-4 for options
      const keyIndex = OPTION_KEYS.indexOf(e.key as "1" | "2" | "3" | "4");
      if (keyIndex >= 0 && keyIndex < 4 && selectedAnswer === undefined && currentQuestion?.options) {
        if (keyIndex < currentQuestion.options.length) {
          handleSelect(keyIndex);
        }
        return;
      }

      // Enter for next question / retake
      if (e.key === "Enter") {
        if (showExplanation && !isLastQuestion) {
          handleNext();
        } else if (isComplete) {
          handleRetake();
        }
      }

      // Space to flip (not used here but reserved)
      if (e.key === " " && showExplanation) {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isComplete, showExplanation, isLastQuestion, selectedAnswer, currentIndex, questions.length, currentQuestion]);

  const handleSelect = useCallback((optionIndex: number) => {
    if (selectedAnswer !== undefined || isComplete || !currentQuestion?.options || optionIndex >= currentQuestion.options.length) return;
    setSelectedAnswers((prev) => ({ ...prev, [currentIndex]: optionIndex }));
  }, [currentIndex, selectedAnswer, isComplete, currentQuestion]);

  const handleNext = useCallback(() => {
    if (!showExplanation) return;

    if (isLastQuestion) {
      const percentage = Math.round((score / questions.length) * 100);
      setIsComplete(true);
      onComplete?.(score, questions.length);
      onQuizComplete?.(percentage);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setShowExplanation(false);
    }
  }, [showExplanation, isLastQuestion, score, questions.length, onComplete, onQuizComplete]);

  const handleRetake = useCallback(() => {
    setCurrentIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setIsComplete(false);
    setScore(0);
    setAnsweredCount(0);
  }, []);

  if (!currentQuestion) return null;

  if (isComplete) {
    return (
      <QuizCompletionScreen
        score={score}
        total={questions.length}
        accuracy={accuracy}
        onRetake={handleRetake}
      />
    );
  }

  const options = currentQuestion.options || [];

  return (
    <div className="w-full" role="region" aria-label="Active Recall Quiz">
      {/* Progress Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-4 mb-6"
      >
        <div className="flex-1">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="font-medium text-foreground">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <motion.span
              key={answeredCount}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className={clsx(
                "px-2 py-0.5 rounded-full text-xs font-mono font-medium",
                answeredCount > 0 ? "bg-accent/15 text-accent border border-accent/30" : "bg-muted text-muted-foreground"
              )}
            >
              {answeredCount > 0 ? `${accuracy}%` : "—"}
            </motion.span>
          </div>
          <motion.div
            className="h-1.5 bg-muted rounded-full overflow-hidden"
            style={{ width: "100%" }}
          >
            <motion.div
              className="h-full bg-gradient-to-r from-accent to-emerald-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${((currentIndex + (showExplanation ? 1 : 0)) / questions.length) * 100}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </motion.div>
        </div>
        <motion.div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-card-border"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <Brain className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-foreground font-mono tabular-nums">
            {score}/{answeredCount || 1}
          </span>
        </motion.div>
      </motion.div>

      {/* Question Card */}
      <motion.div
        ref={questionRef}
        tabIndex={0}
        className="glass-card-hover rounded-2xl p-6 mb-6"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        key={currentIndex}
        transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <p className="text-lg font-medium leading-relaxed text-foreground">
            {currentQuestion.question}
          </p>
        </motion.div>

        {/* Options */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="grid grid-cols-2 gap-3 mt-6"
          role="radiogroup"
          aria-label="Answer options"
        >
          {options.map((option, idx) => (
            <QuizOption
              key={idx}
              label={OPTION_LABELS[idx]}
              text={option}
              isSelected={selectedAnswer === idx}
              isCorrect={isCorrect && idx === correctIndex}
              isWrong={isCorrect === false && idx === selectedAnswer}
              showResult={showExplanation}
              onClick={() => handleSelect(idx)}
            />
          ))}
        </motion.div>

        {/* Explanation Callout */}
        <AnimatePresence mode="wait">
          {showExplanation && (
            <motion.div
              key="explanation"
              initial={{ opacity: 0, y: 10, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -10, height: 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className={clsx(
                "mt-6 p-4 rounded-xl border flex gap-3",
                isCorrect
                  ? "bg-emerald-500/10 border-emerald-500/30"
                  : "bg-rose-500/10 border-rose-500/30"
              )}
            >
              <div
                className={clsx(
                  "flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center mt-0.5",
                  isCorrect ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500"
                )}
              >
                {isCorrect ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground mb-1">
                  {isCorrect ? "Correct!" : "Not quite"}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {currentQuestion.explanation}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Next Question Hint */}
        {showExplanation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-4 text-center"
          >
            <kbd className={clsx(
              "px-3 py-1.5 rounded-lg bg-muted border border-border text-xs font-mono text-muted-foreground",
              isLastQuestion ? "hidden" : "inline-flex"
            )}>
              Enter → Next Question
            </kbd>
            {isLastQuestion && (
              <kbd className="px-3 py-1.5 rounded-lg bg-accent/15 border border-accent/30 text-xs font-mono text-accent">
                Enter → See Results
              </kbd>
            )}
          </motion.div>
        )}
      </motion.div>

      {/* Keyboard hints */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center justify-center gap-4 text-xs text-muted-foreground/60 font-mono"
      >
        <span>Press <kbd className="px-1.5 py-0.5 rounded bg-muted/50 border border-border">1–4</kbd> to answer</span>
        <span className="hidden sm:inline">•</span>
        <span className="hidden sm:inline">Press <kbd className="px-1.5 py-0.5 rounded bg-muted/50 border border-border">Enter</kbd> to continue</span>
      </motion.div>
    </div>
  );
}

interface QuizOptionProps {
  label: string;
  text: string;
  isSelected: boolean;
  isCorrect: boolean;
  isWrong: boolean;
  showResult: boolean;
  onClick: () => void;
}

function QuizOption({ label, text, isSelected, isCorrect, isWrong, showResult, onClick }: QuizOptionProps) {
  const isRevealed = showResult && (isCorrect || isWrong);

  return (
    <motion.button
      onClick={onClick}
      disabled={showResult}
      className={clsx(
        "relative group flex items-start gap-3 p-4 rounded-xl border-2 transition-all duration-200 ease-out",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        isRevealed
          ? isCorrect
            ? "bg-emerald-500/15 border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
            : "bg-rose-500/15 border-rose-500/40 shadow-[0_0_20px_rgba(244,63,94,0.15)]"
          : isSelected
          ? "bg-accent/10 border-accent/40 shadow-[0_0_20px_rgba(16,185,129,0.1)]"
          : "bg-card border-card-border hover:border-white/15 hover:shadow-lg"
      )}
      whileHover={!showResult && !isSelected ? { y: -2, boxShadow: "0 10px 30px rgba(0,0,0,0.3)" } : {}}
      whileTap={!showResult ? { scale: 0.98 } : {}}
      role="radio"
      aria-checked={isSelected}
      aria-disabled={showResult}
    >
      <motion.div
        className={clsx(
          "flex-shrink-0 w-8 h-8 rounded-full border-2 flex items-center justify-center font-mono font-bold text-sm transition-all duration-200",
          isRevealed
            ? isCorrect
              ? "bg-emerald-500 border-emerald-500 text-accent-foreground"
              : "bg-rose-500 border-rose-500 text-rose-500"
            : isSelected
            ? "bg-accent border-accent text-accent-foreground"
            : "border-border text-muted-foreground hover:border-white/30"
        )}
        animate={{
          scale: isSelected && !showResult ? [1, 1.1, 1] : 1,
          rotate: isCorrect ? 360 : 0,
        }}
        transition={{
          scale: { duration: 0.4, ease: [0.34, 1.56, 0.64, 1] },
          rotate: { duration: 0.5, ease: "easeOut" },
        }}
      >
        {isCorrect && showResult ? (
          <CheckCircle2 className="w-4 h-4" />
        ) : isWrong && showResult ? (
          <XCircle className="w-4 h-4" />
        ) : (
          label
        )}
      </motion.div>
      <motion.p
        className={clsx(
          "text-sm leading-relaxed flex-1 transition-colors duration-200",
          isRevealed
            ? isCorrect
              ? "text-emerald-400"
              : "text-rose-400"
            : "text-foreground"
        )}
      >
        {text}
      </motion.p>
      {isRevealed && isCorrect && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-medium"
        >
          <CheckCircle2 className="w-3 h-3" />
          Correct
        </motion.div>
      )}
    </motion.button>
  );
}

interface QuizCompletionScreenProps {
  score: number;
  total: number;
  accuracy: number;
  onRetake: () => void;
}

function QuizCompletionScreen({ score, total, accuracy, onRetake }: QuizCompletionScreenProps) {
  const getRating = (acc: number) => {
    if (acc >= 90) return { label: "Photographic", icon: Award, color: "text-amber-400", bg: "bg-amber-500/15 border-amber-500/30" };
    if (acc >= 75) return { label: "Sharp", icon: Target, color: "text-emerald-400", bg: "bg-emerald-500/15 border-emerald-500/30" };
    if (acc >= 60) return { label: "Building", icon: Brain, color: "text-violet-400", bg: "bg-violet-500/15 border-violet-500/30" };
    return { label: "Review Needed", icon: HelpCircle, color: "text-rose-400", bg: "bg-rose-500/15 border-rose-500/30" };
  };

  const rating = getRating(accuracy);
  const RatingIcon = rating.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      className="w-full text-center"
    >
      {/* Score Circle */}
      <motion.div
        className="relative w-32 h-32 mx-auto mb-6"
        initial={{ rotate: -90 }}
        animate={{ rotate: 0 }}
        transition={{ delay: 0.2, duration: 0.8, ease: "easeOut" }}
      >
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-muted/30"
          />
          <motion.circle
            cx="64"
            cy="64"
            r="56"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            className={clsx(rating.color, "filter drop-shadow-[0_0_8px_currentColor]")}
            style={{
              strokeDasharray: 2 * Math.PI * 56,
              strokeDashoffset: 2 * Math.PI * 56 * (1 - accuracy / 100),
            }}
            initial={{ strokeDashoffset: 2 * Math.PI * 56 }}
            animate={{ strokeDashoffset: 2 * Math.PI * 56 * (1 - accuracy / 100) }}
            transition={{ delay: 0.4, duration: 1, ease: "easeOut" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            className="text-4xl font-bold font-mono tabular-nums text-foreground"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
          >
            {accuracy}%
          </motion.span>
          <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
            Accuracy
          </span>
        </div>
      </motion.div>

      {/* Rating Badge */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className={clsx(
          "inline-flex items-center gap-2 px-4 py-2 rounded-full font-medium text-sm",
          rating.bg
        )}
      >
        <RatingIcon className={clsx("w-4 h-4", rating.color)} />
        <span className={rating.color}>{rating.label}</span>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-6 grid grid-cols-3 gap-4 text-center"
      >
        <div className="p-4 rounded-xl bg-card border border-card-border">
          <div className="text-2xl font-bold font-mono text-accent">{score}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Correct</div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-card-border">
          <div className="text-2xl font-bold font-mono text-rose-400">{total - score}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Missed</div>
        </div>
        <div className="p-4 rounded-xl bg-card border border-card-border">
          <div className="text-2xl font-bold font-mono text-foreground">{total}</div>
          <div className="text-xs text-muted-foreground uppercase tracking-wider">Total</div>
        </div>
      </motion.div>

      {/* Retake Button */}
      <motion.button
        onClick={onRetake}
        className="mt-8 w-full max-w-xs mx-auto px-6 py-3 rounded-xl bg-accent text-accent-foreground font-medium transition-spring hover:shadow-[0_0_30px_rgba(16,185,129,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.98 }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <RotateCcw className="w-4 h-4 inline mr-2" />
        Retake Quiz
      </motion.button>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-4 text-sm text-muted-foreground"
      >
        Tip: Spaced repetition strengthens retention. Try again in 24 hours.
      </motion.p>
    </motion.div>
  );
}