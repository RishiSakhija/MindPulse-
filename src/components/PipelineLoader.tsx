"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  Video,
  FileText,
  Brain,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { clsx } from "clsx";
import type { LucideIcon } from "lucide-react";

interface PipelineLoaderProps {
  elapsedMs?: number;
}

interface PipelineStage {
  id: string;
  icon: LucideIcon;
  label: string;
  description: string;
}

const stages: readonly PipelineStage[] = [
  {
    id: "metadata",
    icon: Video,
    label: "Resolving YouTube metadata & thumbnail",
    description: "Fetching video title, author, and high-res thumbnail",
  },
  {
    id: "transcript",
    icon: FileText,
    label: "Extracting & cleaning full video transcript",
    description: "Downloading captions, decoding entities, removing filler",
  },
  {
    id: "analysis",
    icon: Brain,
    label: "Stripping fluff & distilling mental models via Gemini 3.5",
    description: "Structured JSON extraction with first-principles frameworks",
  },
  {
    id: "generation",
    icon: Zap,
    label: "Generating active-recall quiz & 3D flashcards",
    description: "Scenario-driven MCQs, atomic cards, 5-min micro-experiments",
  },
] as const;

export function PipelineLoader({ elapsedMs = 0 }: PipelineLoaderProps) {
  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000);
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      className="w-full max-w-2xl mx-auto"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.3 }}
        className="text-center mb-10"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-card-border mb-6">
          <motion.span
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            className="w-2 h-2 rounded-full bg-accent"
          />
          <span className="text-sm font-medium text-muted-foreground font-mono">
            Processing with Gemini 3.5 Flash-Lite
          </span>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight mb-2">Distilling Your Episode</h2>
        <p className="text-muted-foreground text-sm">
          This usually takes 15–45 seconds depending on video length
        </p>
      </motion.div>

      {/* Elapsed time */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.3 }}
        className="text-center mb-8"
      >
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/50 border border-border">
          <Loader2 className="w-4 h-4 text-accent animate-spin" />
          <span className="font-mono text-lg font-medium tabular-nums text-foreground">
            {formatTime(elapsedMs)}
          </span>
          <span className="text-xs text-muted-foreground uppercase tracking-wider">elapsed</span>
        </div>
      </motion.div>

      {/* Pipeline Steps */}
      <div className="space-y-4" role="list" aria-label="Processing pipeline stages">
        {stages.map((stage, index) => (
          <PipelineStage
            key={stage.id}
            stage={stage}
            index={index}
            totalStages={stages.length}
            elapsedMs={elapsedMs}
          />
        ))}
      </div>

      {/* Progress bar at bottom */}
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: "auto" }}
        transition={{ delay: 0.5, duration: 0.3 }}
        className="mt-8"
      >
        <div className="relative h-1.5 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-accent to-emerald-400 rounded-full"
            animate={{ width: `${Math.min((elapsedMs / 30000) * 100, 95)}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Stages advance automatically • Your dashboard will appear when complete
        </p>
      </motion.div>
    </motion.div>
  );
}

interface PipelineStageProps {
  stage: typeof stages[0];
  index: number;
  totalStages: number;
  elapsedMs: number;
}

function PipelineStage({ stage, index, totalStages, elapsedMs }: PipelineStageProps) {
  const Icon = stage.icon;

  // Approximate timing for each stage (in ms)
  const stageDuration = 8000; // 8 seconds per stage average
  const stageStartTime = index * stageDuration;
  const stageEndTime = stageStartTime + stageDuration;

  const isActive = elapsedMs >= stageStartTime && elapsedMs < stageEndTime;
  const isComplete = elapsedMs >= stageEndTime;

  const progress = isComplete
    ? 1
    : isActive
    ? Math.max(0, Math.min(1, (elapsedMs - stageStartTime) / stageDuration))
    : 0;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.15 + index * 0.08, duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      className={clsx(
        "relative flex items-start gap-4 group",
        isActive && "ring-1 ring-accent/20 rounded-xl"
      )}
    >
      {/* Connector line */}
      {index < totalStages - 1 && (
        <motion.div
          className="absolute left-[11px] top-8 h-full w-0.5"
          style={{ background: isComplete ? "var(--accent)" : "var(--border)" }}
        >
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: isActive ? `${progress * 100}%` : isComplete ? "100%" : 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="h-full w-full bg-accent origin-top"
            style={{ transformOrigin: "top center" }}
          />
        </motion.div>
      )}

      {/* Step indicator */}
      <motion.div
        className={clsx(
          "relative flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-300",
          isComplete
            ? "bg-accent border-accent"
            : isActive
            ? "border-accent bg-accent/10 ring-4 ring-accent/10"
            : "border-border bg-background"
        )}
        animate={{
          scale: isActive ? [1, 1.1, 1] : 1,
          rotate: isComplete ? 360 : 0,
        }}
        transition={{
          scale: { duration: 1, repeat: isActive ? Infinity : 0, ease: "easeInOut" },
          rotate: { duration: 0.5, ease: "easeOut" },
        }}
      >
        <AnimatePresence mode="wait">
          {isComplete && (
            <motion.div
              key="check"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0, rotate: 90 }}
              transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
              className="text-accent-foreground"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
            </motion.div>
          )}
          {!isComplete && (
            <motion.div
              key="icon"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.2 }}
              className={clsx("text-muted-foreground", isActive && "text-accent")}
            >
              <Icon className="w-3 h-3" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Stage content */}
      <motion.div
        className="flex-1 min-w-0 pt-1"
        animate={{
          x: isActive ? [0, 4, 0] : 0,
        }}
        transition={{ duration: 0.8, repeat: isActive ? Infinity : 0, ease: "easeInOut" }}
      >
        <div className="flex items-baseline gap-2 mb-1">
          <motion.h3
            className={clsx(
              "text-sm font-medium transition-colors duration-200",
              isComplete || isActive ? "text-foreground" : "text-muted-foreground"
            )}
          >
            {stage.label}
          </motion.h3>
          {isActive && (
            <motion.span
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-accent/15 text-accent border border-accent/30 font-mono"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
              Active
            </motion.span>
          )}
          {isComplete && (
            <motion.span
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 font-mono"
            >
              <CheckCircle2 className="w-3 h-3" />
              Complete
            </motion.span>
          )}
        </div>
        <motion.p
          className={clsx(
            "text-xs transition-colors duration-200 line-clamp-2",
            isComplete || isActive ? "text-muted-foreground/80" : "text-muted-foreground/50"
          )}
        >
          {stage.description}
        </motion.p>

        {/* Stage progress bar */}
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: isActive ? 1 : 0, height: isActive ? "auto" : 0 }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="mt-2 h-0.5 bg-muted rounded-full overflow-hidden"
        >
          <motion.div
            className="h-full bg-accent/50 rounded-full"
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}