"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  Search,
  X,
  ChevronRight,
  Download,
  Upload,
  Trash2,
  CheckCircle2,
  Target,
  Sparkles,
  MoreHorizontal,
} from "lucide-react";
import { clsx } from "clsx";
import type { SavedEpisode } from "@/types/mindpulse";
import { searchEpisodes, exportLibraryJSON, importLibraryJSON, deleteEpisode, getSavedEpisodes } from "@/lib/storage";

interface LibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEpisode: (episode: SavedEpisode) => void;
  currentEpisodeId?: string;
}

export function LibraryDrawer({
  isOpen,
  onClose,
  onSelectEpisode,
  currentEpisodeId,
}: LibraryDrawerProps) {
  const [episodes, setEpisodes] = useState<SavedEpisode[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Load episodes on mount and when drawer opens
  useEffect(() => {
    if (isOpen) {
      setEpisodes(getSavedEpisodes());
    }
  }, [isOpen]);

  // Focus search input when drawer opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      // Escape to close
      if (e.key === "Escape") {
        onClose();
        return;
      }

      // Cmd/Ctrl + K to close (toggle)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Handle click outside to close
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  const filteredEpisodes = searchEpisodes(episodes, searchQuery);

  const handleExport = useCallback(() => {
    exportLibraryJSON(episodes);
  }, [episodes]);

  const handleImport = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const merged = await importLibraryJSON(file);
      setEpisodes(merged);
      event.target.value = ""; // Reset input
    } catch (error) {
      console.error("Import failed:", error);
      alert(`Failed to import: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsImporting(false);
    }
  }, []);

  const handleDelete = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("Delete this episode from your library?")) {
      const updated = deleteEpisode(id);
      setEpisodes(updated);
    }
  }, []);

  const handleSelect = useCallback((episode: SavedEpisode) => {
    onSelectEpisode(episode);
    onClose();
  }, [onSelectEpisode, onClose]);

  const formatDate = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Unknown date";
    }
  };

  const getChallengeProgress = (episode: SavedEpisode) => {
    const challenge = episode.analysis.actionChallenges?.[0];
    if (!challenge) return { completed: 0, total: 0 };
    const completed = episode.completedChallengeSteps?.length || 0;
    const total = challenge.completionCriteria?.length || 0;
    return { completed, total };
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer */}
          <motion.div
            ref={drawerRef}
            initial={{ x: "100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-card border-l border-card-border flex flex-col overflow-hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Knowledge Library"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-accent/15">
                  <BookOpen className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <h2 className="font-semibold text-foreground">Knowledge Library</h2>
                  <p className="text-xs text-muted-foreground">
                    {episodes.length} episode{episodes.length !== 1 ? "s" : ""} saved
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExport}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  aria-label="Export library as JSON"
                  title="Export JSON (Backup)"
                >
                  <Download className="w-4 h-4" />
                </button>
                <label className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                  aria-label="Import library from JSON"
                  title="Import JSON (Restore)"
                >
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    className="sr-only"
                    disabled={isImporting}
                  />
                </label>
                <motion.button
                  onClick={onClose}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label="Close library"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* Search */}
            <div className="p-4 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search episodes, authors, or mental models..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted/50 border border-border text-foreground placeholder:text-muted-foreground/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background text-sm"
                  aria-label="Search library"
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground/70 font-mono">
                {filteredEpisodes.length} of {episodes.length} episode{episodes.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Episode List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {filteredEpisodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-64 text-center text-muted-foreground/60">
                  {searchQuery ? (
                    <>
                      <Search className="w-12 h-12 mb-3 opacity-30" />
                      <p className="text-sm">No episodes match {`"${searchQuery}"`}</p>
                      <button
                        onClick={() => setSearchQuery("")}
                        className="mt-2 text-accent hover:underline text-sm font-medium"
                      >
                        Clear search
                      </button>
                    </>
                  ) : (
                    <>
                      <BookOpen className="w-12 h-12 mb-3 opacity-30" />
                      <p className="text-sm">Your library is empty</p>
                      <p className="text-xs mt-1">Process a YouTube video to save your first episode</p>
                    </>
                  )}
                </div>
              ) : (
                filteredEpisodes.map((episode, index) => (
                  <motion.div
                    key={episode.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03, duration: 0.2 }}
                    className={clsx(
                      "relative flex items-start gap-3 p-3 rounded-xl transition-all duration-200 group",
                      "bg-card border border-card-border hover:border-white/10",
                      episode.id === currentEpisodeId
                        ? "bg-accent/5 border-accent/20 ring-1 ring-accent/20"
                        : ""
                    )}
                    onClick={() => handleSelect(episode)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && handleSelect(episode)}
                    aria-current={episode.id === currentEpisodeId ? "true" : "false"}
                  >
                    {/* Thumbnail */}
                    <div className="relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-muted">
                      {episode.analysis.videoId && (
                        <img
                          src={`https://i.ytimg.com/vi/${episode.analysis.videoId}/mqdefault.jpg`}
                          alt=""
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      )}
                      {episode.id === currentEpisodeId && (
                        <div className="absolute inset-0 bg-accent/10 flex items-center justify-center">
                          <CheckCircle2 className="w-5 h-5 text-accent" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-medium text-foreground truncate pr-2">
                          {episode.analysis.videoTitle}
                        </h3>
                        <button
                          onClick={(e) => handleDelete(episode.id, e)}
                          className="flex-shrink-0 p-1.5 rounded-lg text-muted-foreground/40 hover:text-rose-400 hover:bg-rose-500/10 opacity-0 group-hover:opacity-100 transition-all duration-200"
                          aria-label={`Delete \u201C${episode.analysis.videoTitle}\u201D`}
                          title="Remove from library"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {episode.analysis.channelName}
                      </p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground/70 font-mono">
                        <span>{formatDate(episode.savedAt)}</span>
                        <span className="flex items-center gap-1">
                          <Target className="w-3 h-3" />
                          {getChallengeProgress(episode).completed}/{getChallengeProgress(episode).total}
                        </span>
                        {episode.quizBestScore !== undefined && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-accent/15 text-accent border border-accent/30">
                            <Sparkles className="w-3 h-3" />
                            {episode.quizBestScore}%
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Chevron indicator */}
                    <ChevronRight className="flex-shrink-0 w-4 h-4 text-muted-foreground/40" />
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border bg-muted/30">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Cmd/Ctrl+K to close • Click episode to open
                </span>
                {isImporting && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-1 text-accent"
                  >
                    <span className="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    Importing...
                  </motion.span>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}