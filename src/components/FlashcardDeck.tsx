"use client";

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  RotateCcw,
  CheckCircle2,
  Brain,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Minimize2,
  Maximize2,
} from "lucide-react";
import { clsx } from "clsx";
import type { Flashcard } from "@/types/mindpulse";

interface FlashcardDeckProps {
  cards: Flashcard[];
  onMasteryChange?: (masteredCount: number, total: number) => void;
}

export function FlashcardDeck({ cards, onMasteryChange }: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [mastered, setMastered] = useState<Set<number>>(new Set());
  const [showMasteredOnly, setShowMasteredOnly] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const filteredCards = showMasteredOnly
    ? cards.filter((_, idx) => mastered.has(idx))
    : cards;

  const currentCard = filteredCards[currentIndex];
  const originalIndex = cards.findIndex((c) => c.id === currentCard?.id);
  const isMastered = currentCard ? mastered.has(originalIndex) : false;
  const masteredCount = mastered.size;
  const totalCards = cards.length;

  // Notify mastery changes
  useEffect(() => {
    onMasteryChange?.(masteredCount, totalCards);
  }, [masteredCount, totalCards, onMasteryChange]);

  // Reset flip when card changes
  useEffect(() => {
    setFlipped(false);
  }, [currentIndex, showMasteredOnly]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnimating) return;

      switch (e.key) {
        case " ":
          e.preventDefault();
          handleFlip();
          break;
        case "ArrowRight":
          handleNext();
          break;
        case "ArrowLeft":
          handlePrev();
          break;
        case "m":
        case "M":
          handleToggleMastery();
          break;
        case "f":
        case "F":
          setShowMasteredOnly((prev) => !prev);
          break;
        case "r":
        case "R":
          handleReset();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, filteredCards.length, isAnimating, mastered, originalIndex]);

  const handleFlip = useCallback(() => {
    if (isAnimating) return;
    setIsAnimating(true);
    setFlipped((prev) => !prev);
    // Allow next flip after animation
    setTimeout(() => setIsAnimating(false), 500);
  }, [isAnimating]);

  const handleNext = useCallback(() => {
    if (currentIndex < filteredCards.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [currentIndex, filteredCards.length]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [currentIndex]);

  const handleToggleMastery = useCallback(() => {
    if (!currentCard) return;
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(originalIndex)) {
        next.delete(originalIndex);
      } else {
        next.add(originalIndex);
      }
      return next;
    });
  }, [currentCard, originalIndex]);

  const handleReset = useCallback(() => {
    setMastered(new Set());
    setCurrentIndex(0);
    setFlipped(false);
    setShowMasteredOnly(false);
  }, []);

  if (!currentCard || cards.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-12 text-center">
        <Brain className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-2">No Flashcards</h3>
        <p className="text-sm text-muted-foreground">Flashcards will appear here after processing</p>
      </div>
    );
  }

  return (
    <div className="w-full" role="region" aria-label="3D Flashcard Deck">
      {/* Deck Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between gap-4 mb-6"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-accent/15 text-accent">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Flashcard Deck</h3>
            <p className="text-sm text-muted-foreground">
              {filteredCards.length} card{filteredCards.length !== 1 ? "s" : ""}{showMasteredOnly ? " (mastered only)" : ""}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Mastery Progress Ring */}
          <div className="relative w-16 h-16">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                className="text-muted/30"
              />
              <motion.circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="4"
                strokeLinecap="round"
                className="text-accent filter drop-shadow-[0_0_6px_rgba(16,185,129,0.4)]"
                style={{
                  strokeDasharray: 2 * Math.PI * 28,
                  strokeDashoffset: 2 * Math.PI * 28 * (1 - masteredCount / Math.max(totalCards, 1)),
                }}
                initial={{ strokeDashoffset: 2 * Math.PI * 28 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 28 * (1 - masteredCount / Math.max(totalCards, 1)) }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-xs font-bold font-mono tabular-nums text-foreground">
                {masteredCount}/{totalCards}
              </span>
            </div>
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowMasteredOnly((prev) => !prev)}
            className={clsx(
              "px-3 py-1.5 rounded-lg text-sm font-medium transition-smooth",
              showMasteredOnly
                ? "bg-accent/15 text-accent border border-accent/30"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
            aria-pressed={showMasteredOnly}
          >
            {showMasteredOnly ? (
              <>
                <Maximize2 className="w-3.5 h-3.5 inline mr-1" />
                All Cards
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5 inline mr-1" />
                Mastered Only
              </>
            )}
          </button>
        </div>
      </motion.div>

      {/* Progress Bar */}
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        className="mb-6"
      >
        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-accent to-emerald-400 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${((currentIndex + 1) / filteredCards.length) * 100}%` }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-muted-foreground text-center mt-1">
          Card {currentIndex + 1} of {filteredCards.length}
        </p>
      </motion.div>

      {/* 3D Flashcard */}
      <div className="perspective-1500" style={{ perspective: "1500px" }}>
        <motion.div
          className="relative w-full max-w-xl mx-auto transform-style-3d cursor-pointer"
          style={{
            transformStyle: "preserve-3d",
            transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            transition: "transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
          onClick={handleFlip}
          onKeyDown={(e) => e.key === " " && (e.preventDefault(), handleFlip())}
          tabIndex={0}
          role="button"
          aria-label={flipped ? "Flip to front" : "Flip to back"}
          aria-pressed={flipped}
        >
          {/* Front Face */}
          <motion.div
            className="absolute w-full backface-hidden rounded-2xl glass-card-hover p-8"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(0deg)",
            }}
          >
            <div className="flex items-start justify-between mb-6">
              <motion.span
                className="px-3 py-1 rounded-full text-xs font-medium bg-accent/15 text-accent border border-accent/30 font-mono"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {currentCard.tags?.[0] || "Concept"}
              </motion.span>
              <motion.div
                className="text-muted-foreground/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {flipped ? <RotateCcw className="w-5 h-5" /> : <RotateCcw className="w-5 h-5" />}
              </motion.div>
            </div>

            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <p className="text-xl font-medium leading-relaxed text-foreground mb-4">
                {currentCard.front}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60 font-mono">
                <kbd className="px-2 py-1 rounded bg-muted/50 border border-border">Space</kbd>
                <span>to flip</span>
                <span className="hidden sm:inline">•</span>
                <kbd className="px-2 py-1 rounded bg-muted/50 border border-border">← →</kbd>
                <span>navigate</span>
              </div>
            </motion.div>

            {/* Mastery indicator on front */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 flex items-center justify-center gap-2"
            >
              <button
                onClick={(e) => { e.stopPropagation(); handleToggleMastery(); }}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2 rounded-xl transition-smooth",
                  isMastered
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 border border-transparent"
                )}
                aria-pressed={isMastered}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">{isMastered ? "Mastered" : "Mark Mastered"}</span>
              </button>
            </motion.div>
          </motion.div>

          {/* Back Face */}
          <motion.div
            className="absolute w-full backface-hidden rounded-2xl glass-card-hover p-8 rotate-y-180"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <div className="flex items-start justify-between mb-6">
              <motion.span
                className="px-3 py-1 rounded-full text-xs font-medium bg-violet-500/15 text-violet-400 border border-violet-500/30 font-mono"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {currentCard.tags?.[0] || "Concept"}
              </motion.span>
              <motion.div
                className="text-muted-foreground/50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <RotateCcw className="w-5 h-5" />
              </motion.div>
            </div>

            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <p className="text-lg leading-relaxed text-foreground mb-4">
                {currentCard.back}
              </p>
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground/60 font-mono">
                <kbd className="px-2 py-1 rounded bg-muted/50 border border-border">Space</kbd>
                <span>to flip back</span>
              </div>
            </motion.div>

            {/* Mastery indicator on back */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mt-6 flex items-center justify-center gap-2"
            >
              <button
                onClick={(e) => { e.stopPropagation(); handleToggleMastery(); }}
                className={clsx(
                  "flex items-center gap-2 px-4 py-2 rounded-xl transition-smooth",
                  isMastered
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-muted text-muted-foreground hover:bg-muted/80 border border-transparent"
                )}
                aria-pressed={isMastered}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm font-medium">{isMastered ? "Mastered" : "Mark Mastered"}</span>
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>

      {/* Navigation Controls */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mt-8 flex items-center justify-between"
      >
        <motion.button
          onClick={handlePrev}
          disabled={currentIndex === 0 || isAnimating}
          className={clsx(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-smooth",
            currentIndex === 0 || isAnimating
              ? "text-muted-foreground/30 cursor-not-allowed"
              : "text-muted-foreground hover:text-foreground bg-card border border-card-border"
          )}
          whileHover={!(currentIndex === 0 || isAnimating) ? { x: -2 } : {}}
          whileTap={!(currentIndex === 0 || isAnimating) ? { scale: 0.98 } : {}}
          aria-label="Previous card"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Previous</span>
        </motion.button>

        <motion.button
          onClick={handleReset}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground bg-card border border-card-border transition-smooth"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          aria-label="Reset deck"
        >
          <RefreshCw className="w-4 h-4 inline mr-1" />
          Reset
        </motion.button>

        <motion.button
          onClick={handleNext}
          disabled={currentIndex === filteredCards.length - 1 || isAnimating}
          className={clsx(
            "flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-smooth",
            currentIndex === filteredCards.length - 1 || isAnimating
              ? "text-muted-foreground/30 cursor-not-allowed"
              : "text-muted-foreground hover:text-foreground bg-card border border-card-border"
          )}
          whileHover={!(currentIndex === filteredCards.length - 1 || isAnimating) ? { x: 2 } : {}}
          whileTap={!(currentIndex === filteredCards.length - 1 || isAnimating) ? { scale: 0.98 } : {}}
          aria-label="Next card"
        >
          <span className="hidden sm:inline">Next</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </motion.div>

      {/* Keyboard Shortcuts Legend */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-6 pt-6 border-t border-border"
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <kbd className="px-3 py-2 rounded-lg bg-muted/50 border border-border text-muted-foreground/60 font-mono text-center">
            <kbd className="px-1.5 py-0.5 rounded bg-background border border-border">Space</kbd> Flip
          </kbd>
          <kbd className="px-3 py-2 rounded-lg bg-muted/50 border border-border text-muted-foreground/60 font-mono text-center">
            <kbd className="px-1.5 py-0.5 rounded bg-background border border-border">← →</kbd> Navigate
          </kbd>
          <kbd className="px-3 py-2 rounded-lg bg-muted/50 border border-border text-muted-foreground/60 font-mono text-center">
            <kbd className="px-1.5 py-0.5 rounded bg-background border border-border">M</kbd> Mastery
          </kbd>
          <kbd className="px-3 py-2 rounded-lg bg-muted/50 border border-border text-muted-foreground/60 font-mono text-center">
            <kbd className="px-1.5 py-0.5 rounded bg-background border border-border">F</kbd> Filter
          </kbd>
        </div>
      </motion.div>
    </div>
  );
}