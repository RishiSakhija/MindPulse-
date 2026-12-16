"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  Video,
  Sparkles,
  Zap,
  BookOpen,
  Target,
  ArrowLeft,
  RotateCcw,
  XCircle,
  HelpCircle,
  BookOpen as BookOpenIcon,
  Search as SearchIcon,
  Loader2,
} from "lucide-react";
import { clsx } from "clsx";
import { PipelineLoader } from "@/components/PipelineLoader";
import { BentoDashboard } from "@/components/BentoDashboard";
import { LibraryDrawer } from "@/components/LibraryDrawer";
import { getSavedEpisodes, saveEpisode, updateEpisodeProgress, searchEpisodes } from "@/lib/storage";
import type { SavedEpisode } from "@/types/mindpulse";

type AppState = "idle" | "loading" | "ready" | "error";

export default function Home() {
  const [state, setState] = useState<AppState>("idle");
  const [url, setUrl] = useState("");
  const [episode, setEpisode] = useState<SavedEpisode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [savedEpisodes, setSavedEpisodes] = useState<SavedEpisode[]>([]);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [existingEpisodeMatch, setExistingEpisodeMatch] = useState<SavedEpisode | null>(null);
  const [showExistingPrompt, setShowExistingPrompt] = useState(false);

  const elapsedRef = useRef<number>(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sample URLs for quick try
  const sampleUrls = [
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/9bZkp7q19f0",
    "https://www.youtube.com/watch?v=jNQXAC9IVRw",
  ];

  // Load saved episodes on mount
  useEffect(() => {
    setSavedEpisodes(getSavedEpisodes());
  }, []);

  // Timer for elapsed time during loading
  useEffect(() => {
    if (state === "loading") {
      elapsedRef.current = 0;
      setElapsedMs(0);
      intervalRef.current = setInterval(() => {
        elapsedRef.current += 100;
        setElapsedMs(elapsedRef.current);
      }, 100);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [state]);

  const extractVideoId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match?.[1]) return match[1];
      if (match?.[0] && match[0].length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(match[0])) {
        return match[0];
      }
    }
    return null;
  };

  const checkExistingEpisode = useCallback((videoId: string): SavedEpisode | null => {
    return savedEpisodes.find((ep) => ep.analysis.videoId === videoId) || null;
  }, [savedEpisodes]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return;

    const videoId = extractVideoId(trimmedUrl);
    if (!videoId) {
      setError("Invalid YouTube URL. Please paste a valid YouTube video link.");
      return;
    }

    // Check if episode already exists in library
    const existing = checkExistingEpisode(videoId);
    if (existing) {
      setExistingEpisodeMatch(existing);
      setShowExistingPrompt(true);
      return;
    }

    setError(null);
    setState("loading");
    setUrl(""); // Clear input

    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process video");
      }

      // Save to library
      const updatedEpisodes = saveEpisode(data);
      setSavedEpisodes(updatedEpisodes);
      setEpisode(data);
      setState("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
      setState("error");
    }
  }, [url, savedEpisodes, checkExistingEpisode]);

  const handleLoadExisting = useCallback(() => {
    if (existingEpisodeMatch) {
      setEpisode(existingEpisodeMatch);
      setState("ready");
      setShowExistingPrompt(false);
      setExistingEpisodeMatch(null);
    }
  }, [existingEpisodeMatch]);

  const handleProcessExistingAnyway = useCallback(async () => {
    const trimmedUrl = url.trim();
    const videoId = extractVideoId(trimmedUrl);
    if (!videoId) return;

    setError(null);
    setState("loading");
    setUrl("");
    setShowExistingPrompt(false);
    setExistingEpisodeMatch(null);

    try {
      const response = await fetch("/api/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: trimmedUrl }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process video");
      }

      // Save to library (will replace existing)
      const updatedEpisodes = saveEpisode(data);
      setSavedEpisodes(updatedEpisodes);
      setEpisode(data);
      setState("ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
      setState("error");
    }
  }, [url, saveEpisode]);

  const handleProcessAnother = useCallback(() => {
    setEpisode(null);
    setState("idle");
    setError(null);
    setShowExistingPrompt(false);
    setExistingEpisodeMatch(null);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const handleRetry = useCallback(() => {
    setState("idle");
    setError(null);
  }, []);

  const handleSampleClick = (sampleUrl: string) => {
    setUrl(sampleUrl);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  // Handle challenge step toggle from BentoDashboard
  const handleToggleChallengeStep = useCallback((stepIndex: number) => {
    if (!episode) return;
    const updated = updateEpisodeProgress(episode.id, {
      completedChallengeSteps: [
        ...(episode.completedChallengeSteps || []),
        stepIndex,
      ].filter((v, i, a) => a.indexOf(v) === i), // deduplicate
    });
    setSavedEpisodes(updated);
    setEpisode((prev) =>
      prev ? { ...prev, completedChallengeSteps: updated.find((e) => e.id === prev.id)?.completedChallengeSteps || [] } : null
    );
  }, [episode]);

  // Handle quiz completion
  const handleQuizComplete = useCallback((scorePercentage: number) => {
    if (!episode) return;
    const currentBest = episode.quizBestScore || 0;
    if (scorePercentage > currentBest) {
      const updated = updateEpisodeProgress(episode.id, {
        quizBestScore: scorePercentage,
      });
      setSavedEpisodes(updated);
      setEpisode((prev) =>
        prev ? { ...prev, quizBestScore: scorePercentage } : null
      );
    }
  }, [episode]);

  // Handle library episode selection
  const handleSelectLibraryEpisode = useCallback((selectedEpisode: SavedEpisode) => {
    setEpisode(selectedEpisode);
    setState("ready");
    setIsLibraryOpen(false);
  }, []);

  // Keyboard shortcut: Cmd/Ctrl + K to toggle library
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsLibraryOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-background radial-glow grid-pattern">
      {/* Navbar */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-background/80 border-b border-border"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <motion.div
              className="p-2 rounded-xl bg-gradient-to-br from-accent to-emerald-400"
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.1, type: "spring", stiffness: 300, damping: 20 }}
            >
              <Brain className="w-5 h-5 text-background" />
            </motion.div>
            <span className="font-bold text-xl tracking-tight text-foreground">MindPulse</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/50 border border-border">
              <Video className="w-3.5 h-3.5 text-accent" />
              <span className="text-xs font-medium text-foreground font-mono">Gemini 3.5 Flash-Lite</span>
            </div>

            {/* Library Button */}
            <motion.button
              onClick={() => setIsLibraryOpen(true)}
              className={clsx(
                "flex items-center gap-2 px-3 py-1.5 rounded-xl transition-smooth font-mono text-xs",
                savedEpisodes.length > 0
                  ? "bg-muted/50 border border-border text-foreground hover:bg-muted"
                  : "bg-muted/30 border border-border text-muted-foreground/50"
              )}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              aria-label={`Open Knowledge Library (${savedEpisodes.length} episodes)`}
            >
              <BookOpenIcon className="w-3.5 h-3.5" />
              <span>Library</span>
              {savedEpisodes.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-accent/15 text-accent border border-accent/30">
                  {savedEpisodes.length}
                </span>
              )}
              <kbd className="hidden sm:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-background/50 border border-border text-xs text-muted-foreground/60">
                <span className="font-mono">⌘</span>K
              </kbd>
            </motion.button>
          </div>
        </div>
      </motion.nav>

      {/* Main Content */}
      <main className="pt-20 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* State Machine Rendering */}
          <AnimatePresence mode="wait">
            {/* IDLE STATE - Welcome & Input */}
            {state === "idle" && (
              <motion.div
                key="idle"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
                className="w-full max-w-3xl mx-auto"
              >
                {/* Hero Section */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="text-center mb-12"
                >
                  <motion.div
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card border border-card-border mb-6"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.15 }}
                  >
                    <motion.span
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity }}
                      className="w-2 h-2 rounded-full bg-accent"
                    />
                    <span className="text-sm font-medium text-muted-foreground font-mono">
                      Paste a YouTube podcast or lecture URL
                    </span>
                  </motion.div>

                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6 bg-gradient-to-r from-foreground via-foreground to-zinc-400 bg-clip-text text-transparent">
                    Turn Passive Watching
                    <br />
                    <span className="text-gradient-emerald">Into Active Knowledge</span>
                  </h1>

                  <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                    MindPulse uses Gemini 3.5 Flash-Lite to extract mental models, generate active-recall quizzes,
                    create 3D flip flashcards, and design 5-minute action challenges — all from any YouTube video.
                  </p>
                </motion.div>

                {/* Command Input */}
                <motion.form
                  onSubmit={handleSubmit}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="glass-card-hover rounded-2xl p-6 mb-8"
                >
                  <div className="relative">
                    <label htmlFor="youtube-url" className="sr-only">
                      YouTube URL
                    </label>
                    <div className="relative">
                      <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/60" />
                      <input
                        ref={inputRef}
                        id="youtube-url"
                        type="url"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                        className="w-full pl-12 pr-16 py-4 text-lg bg-transparent border-0 focus-visible:ring-0 focus-visible:outline-none text-foreground placeholder:text-muted-foreground/50 font-mono"
                        autoComplete="off"
                        autoFocus
                      />
                      <motion.button
                        type="submit"
                        disabled={!url.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 rounded-xl bg-accent text-accent-foreground font-medium text-sm transition-spring hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none"
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                      >
                        Distill Episode
                      </motion.button>
                    </div>
                  </div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center gap-3 text-rose-400"
                    >
                      <XCircle className="w-5 h-5 flex-shrink-0" />
                      <p className="text-sm">{error}</p>
                    </motion.div>
                  )}

                  {/* Existing Episode Prompt */}
                  {showExistingPrompt && existingEpisodeMatch && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      className="mt-4 p-4 rounded-xl bg-amber-500/15 border border-amber-500/30"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 p-2 rounded-lg bg-amber-500/20">
                          <SearchIcon className="w-5 h-5 text-amber-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-amber-400 mb-1">
                            Already in your library
                          </p>
                          <p className="text-xs text-amber-300/90 mb-3">
                            {'"'} {existingEpisodeMatch.analysis.videoTitle} {'"'} was processed on {new Date(existingEpisodeMatch.savedAt).toLocaleDateString()}.
                          </p>
                          <div className="flex gap-2">
                            <motion.button
                              onClick={handleLoadExisting}
                              className="px-4 py-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 text-sm font-medium transition-colors hover:bg-amber-500/30"
                              whileTap={{ scale: 0.98 }}
                            >
                              Load from Library
                            </motion.button>
                            <motion.button
                              onClick={handleProcessExistingAnyway}
                              className="px-4 py-2 rounded-lg bg-muted border border-border text-sm font-medium transition-colors hover:border-white/15"
                              whileTap={{ scale: 0.98 }}
                            >
                              Process Again
                            </motion.button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </motion.form>

                {/* Sample Quick Try */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="text-center"
                >
                  <p className="text-sm text-muted-foreground/60 mb-4 font-mono uppercase tracking-wider">
                    Quick try with sample videos
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    {sampleUrls.map((sampleUrl, idx) => (
                      <motion.button
                        key={idx}
                        onClick={() => handleSampleClick(sampleUrl)}
                        className="px-4 py-2 rounded-xl bg-card border border-card-border text-sm text-muted-foreground hover:text-foreground hover:border-white/15 transition-smooth font-mono"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.3 + idx * 0.05 }}
                      >
                        Sample {idx + 1}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>

                {/* Feature Highlights */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4"
                >
                  {[
                    { icon: Brain, title: "Mental Models", desc: "First-principles frameworks extracted from the content" },
                    { icon: HelpCircle, title: "Active Recall", desc: "Scenario-driven MCQs that test real understanding" },
                    { icon: BookOpen, title: "3D Flashcards", desc: "Tactile flip cards with spaced repetition scheduling" },
                    { icon: Zap, title: "5-min Challenges", desc: "Micro-experiments to apply learning immediately" },
                    { icon: Target, title: "Executive Hook", desc: "60-second synthesis for busy decision-makers" },
                    { icon: Sparkles, title: "Bento Dashboard", desc: "Beautiful grid layout with progress tracking" },
                  ].map((feature, idx) => (
                    <motion.div
                      key={idx}
                      className="glass-card-hover rounded-xl p-5 text-center"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.35 + idx * 0.04 }}
                    >
                      <div className="p-3 rounded-xl bg-accent/15 text-accent inline-flex mb-4">
                        <feature.icon className="w-6 h-6" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-1">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.desc}</p>
                    </motion.div>
                  ))}
                </motion.div>
              </motion.div>
            )}

            {/* LOADING STATE - Pipeline Loader */}
            {state === "loading" && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-3xl mx-auto"
              >
                <PipelineLoader elapsedMs={elapsedMs} />
              </motion.div>
            )}

            {/* READY STATE - Bento Dashboard */}
            {state === "ready" && episode && (
              <motion.div
                key="ready"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full"
              >
                <BentoDashboard
                  episode={episode}
                  onProcessAnother={handleProcessAnother}
                  onToggleChallengeStep={handleToggleChallengeStep}
                >
                  {/* We need to pass onQuizComplete to ActiveQuiz through BentoDashboard */}
                </BentoDashboard>
              </motion.div>
            )}

            {/* ERROR STATE */}
            {state === "error" && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full max-w-md mx-auto text-center"
              >
                <motion.div
                  className="glass-card-hover rounded-2xl p-12"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                >
                  <motion.div
                    className="p-3 rounded-full bg-rose-500/15 text-rose-400 inline-flex mb-6"
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.1, type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <XCircle className="w-8 h-8" />
                  </motion.div>

                  <h2 className="text-2xl font-bold text-foreground mb-3">Something went wrong</h2>
                  <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
                    {error || "Failed to process the video. This can happen with private, age-restricted, or transcript-less videos."}
                  </p>

                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <motion.button
                      onClick={handleRetry}
                      className="px-6 py-3 rounded-xl bg-accent text-accent-foreground font-medium transition-spring hover:shadow-[0_0_30px_rgba(16,185,129,0.4)]"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <RotateCcw className="w-4 h-4 inline mr-2" />
                      Try Again
                    </motion.button>
                    <motion.button
                      onClick={handleProcessAnother}
                      className="px-6 py-3 rounded-xl bg-card border border-card-border text-foreground font-medium transition-smooth hover:border-white/15"
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <ArrowLeft className="w-4 h-4 inline mr-2" />
                      New Video
                    </motion.button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Library Drawer */}
      <LibraryDrawer
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelectEpisode={handleSelectLibraryEpisode}
        currentEpisodeId={episode?.id}
      />

      {/* Footer */}
      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground/60">
          <p>Built with curiosity & craft by <a href="https://github.com/RishiSakhija" className="hover:text-accent transition-colors" target="_blank" rel="noopener">Rishi Sakhija</a></p>
          <div className="flex items-center gap-4">
            <a href="https://github.com/RishiSakhija/MindPulse-" className="hover:text-accent transition-colors" target="_blank" rel="noopener">
              GitHub
            </a>
            <span>•</span>
            <a href="/LICENSE" className="hover:text-accent transition-colors">
              MIT License
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}