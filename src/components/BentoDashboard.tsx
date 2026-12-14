"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ExternalLink,
  Clock,
  Target,
  Lightbulb,
  Zap,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Brain,
  Trophy,
  Layers,
  Sparkles,
  HelpCircle,
} from "lucide-react";
import { clsx } from "clsx";
import type { SavedEpisode, MentalModel, ActionChallenge } from "@/types/mindpulse";
import { ActiveQuiz } from "./ActiveQuiz";
import { FlashcardDeck } from "./FlashcardDeck";

interface BentoDashboardProps {
  episode: SavedEpisode;
  onToggleChallengeStep?: (stepIndex: number) => void;
  onProcessAnother?: () => void;
  onQuizComplete?: (scorePercentage: number) => void;
}

function handleQuizCompleteCallback(onQuizComplete: BentoDashboardProps["onQuizComplete"], score: number, total: number) {
  const percentage = Math.round((score / total) * 100);
  console.log(`Quiz completed: ${score}/${total} (${percentage}%)`);
  onQuizComplete?.(percentage);
}

function handleMasteryChangeCallback(mastered: number, total: number) {
  console.log(`Flashcard mastery: ${mastered}/${total}`);
}

export function BentoDashboard({ episode, onToggleChallengeStep, onProcessAnother, onQuizComplete }: BentoDashboardProps) {
  const { analysis } = episode;
  const [activeTab, setActiveTab] = useState<"quiz" | "flashcards">("quiz");
  const [expandedModels, setExpandedModels] = useState<Set<number>>(new Set());

  const mentalModels = analysis.mentalModels || [];
  const quizQuestions = analysis.quizQuestions || [];
  const flashcards = analysis.flashcards || [];
  const actionChallenge = analysis.actionChallenges?.[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.34, 1.56, 0.64, 1] }}
      className="w-full max-w-7xl mx-auto space-y-6"
      role="main"
      aria-label="Episode Dashboard"
    >
      {/* Episode Header Card */}
      <EpisodeHeaderCard episode={episode} onProcessAnother={onProcessAnother} />

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column - 8/12 on lg */}
        <div className="lg:col-span-8 space-y-4">
          {/* Executive Hook Hero Card */}
          <ExecutiveHookCard analysis={analysis} />

          {/* Mental Models Grid */}
          {mentalModels.length > 0 && (
            <MentalModelsGrid
              models={mentalModels}
              expandedModels={expandedModels}
              onToggleExpand={setExpandedModels}
            />
          )}

          {/* Action Challenge Card */}
          {actionChallenge && (
            <ActionChallengeCard
              challenge={actionChallenge}
              onToggleStep={onToggleChallengeStep}
            />
          )}

          {/* Interactive Practice Tabs */}
          <InteractivePracticeTabs
            activeTab={activeTab}
            onTabChange={setActiveTab}
            quizQuestions={quizQuestions}
            flashcards={flashcards}
            onQuizComplete={onQuizComplete}
            onMasteryChange={handleMasteryChangeCallback}
          />
        </div>

        {/* Right Column - 4/12 on lg (Sidebar) */}
        <aside className="lg:col-span-4 space-y-4">
          <ProgressSidebar
            episode={episode}
            mentalModelsCount={mentalModels.length}
            quizCount={quizQuestions.length}
            flashcardCount={flashcards.length}
          />
        </aside>
      </div>
    </motion.div>
  );
}

/* ==========================================
   EPISODE HEADER CARD
   ========================================== */
interface EpisodeHeaderCardProps {
  episode: SavedEpisode;
  onProcessAnother?: () => void;
}

function EpisodeHeaderCard({ episode, onProcessAnother }: EpisodeHeaderCardProps) {
  const { analysis } = episode;
  const timeSaved = analysis.mentalModels?.reduce((acc) => acc + 5, 0) || 15;

  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
    >
      <div className="flex items-start sm:items-center gap-4">
        <div className="relative w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 rounded-xl overflow-hidden bg-muted">
          {analysis.videoId && (
            <img
              src={`https://i.ytimg.com/vi/${analysis.videoId}/maxresdefault.jpg`}
              alt=""
              className="w-full h-full object-cover"
              loading="lazy"
            />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-400 border border-violet-500/30 font-mono">
              Episode
            </span>
            <a
              href={analysis.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground/60 hover:text-accent transition-colors"
              aria-label="Open on YouTube"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate mb-1">
            {analysis.videoTitle}
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <span>{analysis.channelName}</span>
            <span>•</span>
            <span className="font-mono">{formatDuration(analysis.durationSeconds)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:ml-auto">
        <div className={clsx(
          "px-4 py-2 rounded-xl font-medium flex items-center gap-2",
          "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
        )}>
          <Clock className="w-4 h-4" />
          <span className="font-mono">~{timeSaved} min saved</span>
        </div>
        {onProcessAnother && (
          <motion.button
            onClick={onProcessAnother}
            className="px-5 py-2.5 rounded-xl bg-accent text-accent-foreground font-medium transition-spring hover:shadow-[0_0_30px_rgba(16,185,129,0.4)]"
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
          >
            <Sparkles className="w-4 h-4 inline mr-2" />
            Process Another
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}

/* ==========================================
   EXECUTIVE HOOK HERO CARD
   ========================================== */
interface ExecutiveHookCardProps {
  analysis: SavedEpisode["analysis"];
}

function ExecutiveHookCard({ analysis }: ExecutiveHookCardProps) {
  // Extract core thesis and paradigm shift from executiveHook string
  const hookParts = analysis.executiveHook?.split(". ") || [];
  const coreThesis = hookParts[0] || analysis.executiveHook || "Key insight extracted from the episode.";
  const paradigmShift = hookParts[1] || "This reframes how you approach the topic.";

  return (
    <motion.div
      className="relative glass-card-hover rounded-2xl p-6 overflow-hidden"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      {/* Ambient glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-violet-500/5 pointer-events-none" />

      <div className="relative flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg bg-accent/15">
              <Target className="w-4 h-4 text-accent" />
            </div>
            <span className="text-sm font-medium text-accent uppercase tracking-wider font-mono">
              60-Second Executive Hook
            </span>
          </div>
          <motion.p
            className="text-lg sm:text-xl font-medium leading-relaxed text-foreground"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {coreThesis}
          </motion.p>
        </div>

        {/* Paradigm Shift Callout */}
        <motion.div
          className={clsx(
            "flex-shrink-0 w-full sm:w-72 p-4 rounded-xl border",
            "bg-violet-500/10 border-violet-500/30"
          )}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-4 h-4 text-violet-400" />
            <span className="text-xs font-semibold text-violet-400 uppercase tracking-wider font-mono">
              Paradigm Shift
            </span>
          </div>
          <p className="text-sm text-violet-300 leading-relaxed">
            {paradigmShift}
          </p>
        </motion.div>
      </div>

      {/* Key Takeaways Preview */}
      {analysis.keyTakeaways && analysis.keyTakeaways.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 pt-6 border-t border-border"
        >
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider font-mono">
              Key Takeaways
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {analysis.keyTakeaways.slice(0, 4).map((takeaway, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + idx * 0.05 }}
                className="flex items-start gap-2 text-sm text-muted-foreground/80"
              >
                <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-accent/50 mt-1.5" />
                <span>{takeaway}</span>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

/* ==========================================
   MENTAL MODELS GRID
   ========================================== */
interface MentalModelsGridProps {
  models: MentalModel[];
  expandedModels: Set<number>;
  onToggleExpand: React.Dispatch<React.SetStateAction<Set<number>>>;
}

function MentalModelsGrid({ models, expandedModels, onToggleExpand }: MentalModelsGridProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-violet-500/15">
            <Layers className="w-4 h-4 text-violet-400" />
          </div>
          <h3 className="font-semibold text-foreground">Mental Models & Frameworks</h3>
        </div>
        <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-muted text-muted-foreground">
          {models.length} models
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {models.map((model, idx) => (
          <MentalModelCard
            key={model.id || idx}
            model={model}
            index={idx}
            isExpanded={expandedModels.has(idx)}
            onToggle={() => onToggleExpand((prev) => {
              const next = new Set(prev);
              if (next.has(idx)) next.delete(idx);
              else next.add(idx);
              return next;
            })}
          />
        ))}
      </div>
    </motion.div>
  );
}

interface MentalModelCardProps {
  model: MentalModel;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
}

function MentalModelCard({ model, index, isExpanded, onToggle }: MentalModelCardProps) {
  return (
    <motion.div
      className="glass-card-hover rounded-xl p-5"
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 + index * 0.03 }}
    >
      <div className="flex items-start gap-3 mb-3">
        <motion.div
          className="flex-shrink-0 w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm font-mono"
          style={{ background: `hsl(${index * 60 + 150}, 60%, 45%)` }}
          initial={{ scale: 0, rotate: -90 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: 0.3 + index * 0.03, type: "spring", stiffness: 300, damping: 20 }}
        >
          {index + 1}
        </motion.div>
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-foreground truncate">{model.name}</h4>
          <p className="text-xs text-muted-foreground font-medium capitalize">{model.category}</p>
        </div>
        <button
          onClick={onToggle}
          className="p-1.5 rounded-lg text-muted-foreground/60 hover:text-foreground hover:bg-muted transition-colors"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? "Collapse" : "Expand"}
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
      </div>

      <AnimatePresence mode="wait">
        {isExpanded && (
          <motion.div
            key="expanded"
            initial={{ opacity: 0, height: 0, y: -10 }}
            animate={{ opacity: 1, height: "auto", y: 0 }}
            exit={{ opacity: 0, height: 0, y: -10 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="space-y-3 pt-2 border-t border-border"
          >
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">How It Works</span>
              <p className="text-sm text-foreground/90 leading-relaxed">{model.description}</p>
            </div>
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider font-mono">When to Apply</span>
              <p className="text-sm text-accent/90 leading-relaxed font-medium">{model.applicability?.[0] || "Universal decision-making"}</p>
            </div>
            {model.confidenceScore && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span>Confidence:</span>
                <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-accent to-emerald-400 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${model.confidenceScore * 100}%` }}
                    transition={{ delay: 0.3, duration: 0.5 }}
                  />
                </div>
                <span className="font-mono tabular-nums">{Math.round(model.confidenceScore * 100)}%</span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ==========================================
   ACTION CHALLENGE CARD
   ========================================== */
interface ActionChallengeCardProps {
  challenge: ActionChallenge;
  onToggleStep?: (stepIndex: number) => void;
}

function ActionChallengeCard({ challenge, onToggleStep }: ActionChallengeCardProps) {
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const steps = challenge.completionCriteria || [];
  const completedCount = completedSteps.size;
  const totalSteps = steps.length;
  const progress = totalSteps > 0 ? completedCount / totalSteps : 0;

  const handleToggle = (idx: number) => {
    setCompletedSteps((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
    onToggleStep?.(idx);
  };

  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-rose-500/15">
            <Zap className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{challenge.title}</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {challenge.estimatedMinutes || 5}-minute micro-experiment
            </p>
          </div>
        </div>

        {/* Progress Ring */}
        <div className="relative w-14 h-14 flex-shrink-0">
          <svg className="w-full h-full transform -rotate-90">
            <circle cx="28" cy="28" r="24" fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/30" />
            <motion.circle
              cx="28"
              cy="28"
              r="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
              className="text-rose-400 filter drop-shadow-[0_0_6px_rgba(244,63,94,0.4)]"
              style={{
                strokeDasharray: 2 * Math.PI * 24,
                strokeDashoffset: 2 * Math.PI * 24 * (1 - progress),
              }}
              initial={{ strokeDashoffset: 2 * Math.PI * 24 }}
              animate={{ strokeDashoffset: 2 * Math.PI * 24 * (1 - progress) }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold font-mono tabular-nums text-foreground">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>
      </div>

      <div className="space-y-3" role="list" aria-label="Action steps">
        {steps.map((step: string, idx: number) => (
          <motion.button
            key={idx}
            onClick={() => handleToggle(idx)}
            className={clsx(
              "w-full text-left p-4 rounded-xl transition-all duration-200 flex items-center gap-3 group",
              "bg-card border border-card-border hover:border-white/10",
              completedSteps.has(idx)
                ? "bg-emerald-500/10 border-emerald-500/30"
                : ""
            )}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + idx * 0.05 }}
            role="listitem"
          >
            <motion.div
              className={clsx(
                "flex-shrink-0 w-6 h-6 rounded-lg border-2 flex items-center justify-center transition-all duration-200",
                completedSteps.has(idx)
                  ? "bg-emerald-500 border-emerald-500 text-accent-foreground"
                  : "border-border text-muted-foreground/50 hover:border-white/30"
              )}
              animate={{
                scale: completedSteps.has(idx) ? [1, 1.2, 1] : 1,
                rotate: completedSteps.has(idx) ? 360 : 0,
              }}
              transition={{
                scale: { duration: 0.3, ease: [0.34, 1.56, 0.64, 1] },
                rotate: { duration: 0.4, ease: "easeOut" },
              }}
            >
              {completedSteps.has(idx) && <CheckCircle2 className="w-3.5 h-3.5" />}
            </motion.div>

            <motion.p
              className={clsx(
                "text-sm leading-relaxed flex-1 transition-colors duration-200",
                completedSteps.has(idx) ? "text-emerald-400 line-through" : "text-foreground"
              )}
            >
              {step}
            </motion.p>

            <motion.span
              className={clsx(
                "text-xs font-mono font-medium px-2 py-0.5 rounded transition-colors",
                completedSteps.has(idx)
                  ? "bg-emerald-500/20 text-emerald-400"
                  : "bg-muted text-muted-foreground/60"
              )}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              {completedSteps.has(idx) ? "Done" : "Tap"}
            </motion.span>
          </motion.button>
        ))}
      </div>

      {completedCount === totalSteps && totalSteps > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 20 }}
          className="mt-4 p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-3 text-emerald-400"
        >
          <Trophy className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium">Challenge Complete!</p>
            <p className="text-sm text-emerald-400/80">You&apos;ve executed all steps. Reflection solidifies learning.</p>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}

/* ==========================================
   INTERACTIVE PRACTICE TABS
   ========================================== */
interface InteractivePracticeTabsProps {
  activeTab: "quiz" | "flashcards";
  onTabChange: (tab: "quiz" | "flashcards") => void;
  quizQuestions: SavedEpisode["analysis"]["quizQuestions"];
  flashcards: SavedEpisode["analysis"]["flashcards"];
  onQuizComplete?: (scorePercentage: number) => void;
  onMasteryChange: (mastered: number, total: number) => void;
}

function InteractivePracticeTabs({
  activeTab,
  onTabChange,
  quizQuestions,
  flashcards,
  onQuizComplete,
  onMasteryChange,
}: InteractivePracticeTabsProps) {
  const hasQuiz = quizQuestions && quizQuestions.length > 0;
  const hasFlashcards = flashcards && flashcards.length > 0;

  if (!hasQuiz && !hasFlashcards) return null;

  return (
    <motion.div
      className="glass-card-hover rounded-2xl overflow-hidden"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
    >
      {/* Tab Bar */}
      <div className="flex border-b border-border bg-muted/30">
        {hasQuiz && (
          <button
            onClick={() => onTabChange("quiz")}
            className={clsx(
              "flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors relative",
              activeTab === "quiz"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            aria-selected={activeTab === "quiz"}
            role="tab"
          >
            <HelpCircle className="w-4 h-4" />
            Active Recall Quiz
            <span className={clsx(
              "px-2 py-0.5 rounded-full text-xs font-mono",
              activeTab === "quiz" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
            )}>
              {quizQuestions?.length || 0} Q
            </span>
          </button>
        )}
        {hasFlashcards && (
          <button
            onClick={() => onTabChange("flashcards")}
            className={clsx(
              "flex items-center gap-2 px-5 py-3.5 text-sm font-medium transition-colors relative",
              activeTab === "flashcards"
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            aria-selected={activeTab === "flashcards"}
            role="tab"
          >
            <BookOpen className="w-4 h-4" />
            3D Flashcards
            <span className={clsx(
              "px-2 py-0.5 rounded-full text-xs font-mono",
              activeTab === "flashcards" ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground"
            )}>
              {flashcards?.length || 0} cards
            </span>
          </button>
        )}

        {/* Active Indicator */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            className="absolute bottom-0 h-0.5 bg-accent"
            initial={{ width: 0 }}
            animate={{ width: "100%" }}
            exit={{ width: 0 }}
            transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
            style={{
              width: activeTab === "quiz" ? (hasFlashcards ? "50%" : "100%") : "100%",
              left: activeTab === "quiz" ? 0 : (hasQuiz ? "50%" : 0),
            }}
          />
        </AnimatePresence>
      </div>

      {/* Tab Panels */}
      <div className="p-6">
        <AnimatePresence mode="wait">
          {activeTab === "quiz" && hasQuiz && (
            <motion.div
              key="quiz"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <ActiveQuiz
                questions={quizQuestions!}
                onComplete={(score, total) => handleQuizCompleteCallback(onQuizComplete, score, total)}
                onQuizComplete={onQuizComplete}
              />
            </motion.div>
          )}

          {activeTab === "flashcards" && hasFlashcards && (
            <motion.div
              key="flashcards"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <FlashcardDeck
                cards={flashcards!}
                onMasteryChange={onMasteryChange}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ==========================================
   PROGRESS SIDEBAR
   ========================================== */
interface ProgressSidebarProps {
  episode: SavedEpisode;
  mentalModelsCount: number;
  quizCount: number;
  flashcardCount: number;
}

function ProgressSidebar({ episode, mentalModelsCount, quizCount, flashcardCount }: ProgressSidebarProps) {
  const { analysis } = episode;

  return (
    <div className="space-y-4">
      {/* Mastery Overview Card */}
      <motion.div
        className="glass-card-hover rounded-xl p-5 sticky top-24"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.35 }}
      >
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-400" />
          Mastery Overview
        </h3>

        <div className="space-y-4">
          <ProgressStat
            label="Mental Models"
            value={mentalModelsCount}
            icon={<Layers className="w-4 h-4" />}
            color="violet"
          />
          <ProgressStat
            label="Quiz Questions"
            value={quizCount}
            icon={<HelpCircle className="w-4 h-4" />}
            color="blue"
          />
          <ProgressStat
            label="Flashcards"
            value={flashcardCount}
            icon={<BookOpen className="w-4 h-4" />}
            color="emerald"
          />
          <ProgressStat
            label="Action Steps"
            value={analysis.actionChallenges?.[0]?.completionCriteria?.length || 0}
            icon={<Zap className="w-4 h-4" />}
            color="rose"
          />
        </div>

        <div className="mt-6 pt-4 border-t border-border">
          <p className="text-xs text-muted-foreground mb-3">Overall Progress</p>
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-violet-500 via-blue-500 to-emerald-500 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "65%" }}
              transition={{ delay: 0.5, duration: 1, ease: "easeOut" }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1 text-right">65% Complete</p>
        </div>
      </motion.div>

      {/* Episode Meta Card */}
      <motion.div
        className="glass-card rounded-xl p-5"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <Brain className="w-5 h-5 text-accent" />
          Episode Details
        </h3>
        <div className="space-y-3 text-sm">
          <MetaRow label="Duration" value={formatDuration(analysis.durationSeconds)} />
          <MetaRow label="Processed" value={formatDate(analysis.processedAt)} />
          <MetaRow label="Channel" value={analysis.channelName} />
          <MetaRow label="Models Found" value={mentalModelsCount.toString()} />
        </div>
      </motion.div>
    </div>
  );
}

interface ProgressStatProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: "violet" | "blue" | "emerald" | "rose";
}

function ProgressStat({ label, value, icon, color }: ProgressStatProps) {
  const colorClasses = {
    violet: "text-violet-400 bg-violet-500/15",
    blue: "text-blue-400 bg-blue-500/15",
    emerald: "text-emerald-400 bg-emerald-500/15",
    rose: "text-rose-400 bg-rose-500/15",
  };

  return (
    <div className="flex items-center gap-3">
      <div className={clsx("p-2 rounded-lg", colorClasses[color])}>
        {icon}
      </div>
      <div className="flex-1">
        <p className="text-xs text-muted-foreground uppercase tracking-wider font-mono">{label}</p>
        <p className="text-2xl font-bold font-mono tabular-nums text-foreground">{value}</p>
      </div>
    </div>
  );
}

interface MetaRowProps {
  label: string;
  value: string;
}

function MetaRow({ label, value }: MetaRowProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground truncate max-w-[60%] text-right">{value}</span>
    </div>
  );
}

/* ==========================================
   UTILITIES
   ========================================== */
function formatDuration(seconds: number): string {
  if (!seconds || seconds < 60) return "< 1 min";
  const mins = Math.floor(seconds / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins} min`;
}

function formatDate(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recently";
  }
}