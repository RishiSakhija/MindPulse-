"use client";

import { useState } from "react";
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
  Quote,
  FileText,
  ListChecks,
} from "lucide-react";
import { clsx } from "clsx";
import type { SavedEpisode, MentalModel, ActionChallenge, EpisodeSummary } from "@/types/mindpulse";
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
  const summary = analysis.summary;

  // Calculate duration for display
  const durationMinutes = episode.durationMinutes || (analysis.durationSeconds > 0 ? Math.round(analysis.durationSeconds / 60) : 0);
  const estimatedMinutesSaved = Math.max(1, Math.round(durationMinutes * 0.85));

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
      <EpisodeHeaderCard
        episode={episode}
        onProcessAnother={onProcessAnother}
        durationMinutes={durationMinutes}
        estimatedMinutesSaved={estimatedMinutesSaved}
      />

      {/* Main Content - Single Column for Reading Flow */}
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* ==========================================
            PRIMARY SECTION: SUMMARY & KEY NOTES
            ========================================== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="space-y-6"
        >
          {/* Executive Overview Card */}
          <ExecutiveOverviewCard
            analysis={analysis}
            summary={summary}
          />

          {/* Key Points (TL;DR Highlights) */}
          {summary?.keyPoints?.length && (
            <KeyPointsCard keyPoints={summary.keyPoints} />
          )}

          {/* Detailed Key Notes (Topic-by-Topic Breakdown) */}
          {summary?.keyNotes?.length && (
            <KeyNotesCard keyNotes={summary.keyNotes} />
          )}

          {/* Notable Quotes */}
          {summary?.notableQuotes?.length && (
            <NotableQuotesCard quotes={summary.notableQuotes} />
          )}

          {/* Fallback for old episodes without summary */}
          {!summary && analysis.keyTakeaways?.length && (
            <LegacyTakeawaysCard keyTakeaways={analysis.keyTakeaways} />
          )}
        </motion.div>

        {/* ==========================================
            SECONDARY SECTION: ACTIVE RECALL & PRACTICE
            ========================================== */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="space-y-6"
        >
          <SectionHeader
            title="Active Recall & Practice"
            subtitle="Test your understanding and reinforce learning"
            icon={<Brain className="w-5 h-5" />}
          />

          {/* Mental Models Grid (Expanded by Default) */}
          {mentalModels.length > 0 && (
            <MentalModelsGrid
              models={mentalModels}
              expandedModels={expandedModels}
              onToggleExpand={setExpandedModels}
              defaultExpanded={true}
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
        </motion.div>
      </div>

      {/* Sidebar - Only on Large Screens */}
      <aside className="hidden lg:block lg:fixed lg:top-24 lg:right-8 lg:w-72 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto lg:space-y-4">
        <ProgressSidebar
          episode={episode}
          mentalModelsCount={mentalModels.length}
          quizCount={quizQuestions.length}
          flashcardCount={flashcards.length}
          durationMinutes={durationMinutes}
        />
      </aside>
    </motion.div>
  );
}

/* ==========================================
   EPISODE HEADER CARD
   ========================================== */
interface EpisodeHeaderCardProps {
  episode: SavedEpisode;
  onProcessAnother?: () => void;
  durationMinutes: number;
  estimatedMinutesSaved: number;
}

function EpisodeHeaderCard({ episode, onProcessAnother, durationMinutes, estimatedMinutesSaved }: EpisodeHeaderCardProps) {
  const { analysis } = episode;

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
            <span className="font-mono">{durationMinutes} min watch</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3 sm:ml-auto">
        {/* Clean Duration Badge */}
        <div className={clsx(
          "px-4 py-2 rounded-xl font-medium flex items-center gap-2",
          "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
        )}>
          <Clock className="w-4 h-4" />
          <span className="font-mono">
            ⏱️ {durationMinutes}m video • Saves ~{estimatedMinutesSaved}m
          </span>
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
   EXECUTIVE OVERVIEW CARD
   ========================================== */
interface ExecutiveOverviewCardProps {
  analysis: SavedEpisode["analysis"];
  summary?: EpisodeSummary;
}

function ExecutiveOverviewCard({ analysis, summary }: ExecutiveOverviewCardProps) {
  const overview = summary?.overview || analysis.executiveHook;
  const paradigmShift = summary ? "" : (analysis.executiveHook?.split(". ")[1] || "This reframes how you approach the topic.");

  return (
    <motion.div
      className="relative glass-card-hover rounded-2xl p-6 overflow-hidden"
    >
      {/* Ambient glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-transparent to-violet-500/5 pointer-events-none" />

      <div className="relative">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 rounded-lg bg-accent/15">
            <Target className="w-4 h-4 text-accent" />
          </div>
          <span className="text-sm font-medium text-accent uppercase tracking-wider font-mono">
            Executive Overview
          </span>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="prose prose-invert max-w-none text-foreground/90 leading-relaxed"
        >
          <p className="text-lg leading-relaxed mb-4">{overview}</p>
          {paradigmShift && (
            <div className={clsx(
              "mt-4 p-4 rounded-xl border",
              "bg-violet-500/10 border-violet-500/30"
            )}>
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-semibold text-violet-400 uppercase tracking-wider font-mono">
                  Paradigm Shift
                </span>
              </div>
              <p className="text-sm text-violet-300 leading-relaxed">{paradigmShift}</p>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ==========================================
   KEY POINTS CARD (TL;DR HIGHLIGHTS)
   ========================================== */
interface KeyPointsCardProps {
  keyPoints: string[];
}

function KeyPointsCard({ keyPoints }: KeyPointsCardProps) {
  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-blue-500/15">
          <ListChecks className="w-4 h-4 text-blue-400" />
        </div>
        <h3 className="font-semibold text-foreground">Key Points (TL;DR)</h3>
        <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-blue-500/15 text-blue-400 border border-blue-500/30">
          {keyPoints.length} takeaways
        </span>
      </div>

      <div className="space-y-3">
        {keyPoints.map((point, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + idx * 0.05 }}
            className="flex items-start gap-3 p-4 rounded-xl bg-card border border-card-border"
          >
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500/15 flex items-center justify-center font-bold text-sm font-mono text-blue-400">
              {idx + 1}
            </div>
            <p className="flex-1 text-foreground leading-relaxed">{point}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* ==========================================
   KEY NOTES CARD (TOPIC-BY-TOPIC BREAKDOWN)
   ========================================== */
interface KeyNotesCardProps {
  keyNotes: EpisodeSummary["keyNotes"];
}

function KeyNotesCard({ keyNotes }: KeyNotesCardProps) {
  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-violet-500/15">
          <FileText className="w-4 h-4 text-violet-400" />
        </div>
        <h3 className="font-semibold text-foreground">Detailed Key Notes</h3>
        <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-violet-500/15 text-violet-400 border border-violet-500/30">
          {keyNotes.length} topics
        </span>
      </div>

      <div className="space-y-6">
        {keyNotes.map((note, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 + idx * 0.06 }}
            className="space-y-4"
          >
            {/* Topic Header */}
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center font-bold text-sm font-mono text-violet-400">
                {idx + 1}
              </div>
              <div className="flex-1">
                <h4 className="text-lg font-semibold text-foreground">{note.topic}</h4>
                <p className="text-sm text-muted-foreground/80 mt-1">{note.summary}</p>
              </div>
            </div>

            {/* Bullets */}
            <div className="ml-10 space-y-2 border-l-2 border-violet-500/20 pl-4">
              {note.bullets.map((bullet, bIdx) => (
                <motion.div
                  key={bIdx}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + idx * 0.06 + bIdx * 0.03 }}
                  className="flex items-start gap-2 text-sm text-foreground/90 leading-relaxed"
                >
                  <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5" />
                  <span>{bullet}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* ==========================================
   NOTABLE QUOTES CARD
   ========================================== */
interface NotableQuotesCardProps {
  quotes: string[];
}

function NotableQuotesCard({ quotes }: NotableQuotesCardProps) {
  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-amber-500/15">
          <Quote className="w-4 h-4 text-amber-400" />
        </div>
        <h3 className="font-semibold text-foreground">Notable Takeaways</h3>
        <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-amber-500/15 text-amber-400 border border-amber-500/30">
          {quotes.length} quotes
        </span>
      </div>

      <div className="space-y-4">
        {quotes.map((quote, idx) => (
          <motion.blockquote
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + idx * 0.08 }}
            className="relative pl-6 border-l-4 border-amber-500/40 bg-amber-500/5 rounded-r-xl py-3"
          >
            <p className="text-foreground/90 italic leading-relaxed">&quot;{quote}&quot;</p>
          </motion.blockquote>
        ))}
      </div>
    </motion.div>
  );
}

/* ==========================================
   LEGACY TAKEAWAYS CARD (FALLBACK FOR OLD EPISODES)
   ========================================== */
interface LegacyTakeawaysCardProps {
  keyTakeaways: string[];
}

function LegacyTakeawaysCard({ keyTakeaways }: LegacyTakeawaysCardProps) {
  return (
    <motion.div
      className="glass-card-hover rounded-2xl p-6"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      <div className="flex items-center gap-2 mb-4">
        <div className="p-1.5 rounded-lg bg-muted">
          <Sparkles className="w-4 h-4 text-muted-foreground" />
        </div>
        <h3 className="font-semibold text-foreground">Key Takeaways</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {keyTakeaways.map((takeaway, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + idx * 0.05 }}
            className="flex items-start gap-2 text-sm text-muted-foreground/80 p-3 rounded-lg bg-card border border-card-border"
          >
            <span className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-accent/50 mt-1.5" />
            <span>{takeaway}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

/* ==========================================
   SECTION HEADER
   ========================================== */
interface SectionHeaderProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
}

function SectionHeader({ title, subtitle, icon }: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-xl bg-card border border-card-border">
      <div className="p-2 rounded-lg bg-accent/15">
        {icon}
      </div>
      <div>
        <h2 className="font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  );
}

/* ==========================================
   MENTAL MODELS GRID (EXPANDED BY DEFAULT)
   ========================================== */
interface MentalModelsGridProps {
  models: MentalModel[];
  expandedModels: Set<number>;
  onToggleExpand: React.Dispatch<React.SetStateAction<Set<number>>>;
  defaultExpanded?: boolean;
}

function MentalModelsGrid({ models, expandedModels, onToggleExpand, defaultExpanded = false }: MentalModelsGridProps) {
  // Initialize expanded state if defaultExpanded and no manual toggles yet
  const [isDefaultExpanded, setIsDefaultExpanded] = useState(defaultExpanded);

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
            isExpanded={isDefaultExpanded ? true : expandedModels.has(idx)}
            onToggle={() => {
              setIsDefaultExpanded(false);
              onToggleExpand((prev) => {
                const next = new Set(prev);
                if (next.has(idx)) next.delete(idx);
                else next.add(idx);
                return next;
              });
            }}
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
  durationMinutes: number;
}

function ProgressSidebar({ episode, mentalModelsCount, quizCount, flashcardCount, durationMinutes }: ProgressSidebarProps) {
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
          <p className="text-xs text-muted-foreground mb-3">Video Duration</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-foreground">{durationMinutes} min</p>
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
          <MetaRow label="Duration" value={`${durationMinutes} min`} />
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