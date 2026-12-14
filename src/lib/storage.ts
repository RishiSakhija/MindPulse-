"use client";

import type { SavedEpisode } from "@/types/mindpulse";

const STORAGE_KEY = "mindpulse_library_v1";

/**
 * Check if we're running in the browser (not SSR)
 */
function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

/**
 * Safely parse JSON with error handling
 */
function safeParse<T>(json: string, fallback: T): T {
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

/**
 * Get all saved episodes from localStorage, sorted newest-first
 */
export function getSavedEpisodes(): SavedEpisode[] {
  if (!isBrowser()) return [];

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const episodes = safeParse<SavedEpisode[]>(raw, []);
    // Sort by savedAt descending (newest first)
    return episodes.sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  } catch {
    return [];
  }
}

/**
 * Save/upsert an episode in localStorage
 * Returns the updated list of all episodes
 */
export function saveEpisode(episode: SavedEpisode): SavedEpisode[] {
  if (!isBrowser()) return [];

  try {
    const existing = getSavedEpisodes();
    const filtered = existing.filter((ep) => ep.id !== episode.id);
    const updated = [episode, ...filtered];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return getSavedEpisodes();
  }
}

/**
 * Update episode progress (completed challenge steps or quiz best score)
 */
export function updateEpisodeProgress(
  id: string,
  updates: Partial<Pick<SavedEpisode, "completedChallengeSteps" | "quizBestScore">>
): SavedEpisode[] {
  if (!isBrowser()) return [];

  try {
    const existing = getSavedEpisodes();
    const index = existing.findIndex((ep) => ep.id === id);

    if (index === -1) return existing;

    const updated = [...existing];
    updated[index] = {
      ...updated[index],
      ...updates,
      lastAccessedAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return getSavedEpisodes();
  }
}

/**
 * Delete an episode by ID
 */
export function deleteEpisode(id: string): SavedEpisode[] {
  if (!isBrowser()) return [];

  try {
    const existing = getSavedEpisodes();
    const filtered = existing.filter((ep) => ep.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return filtered;
  } catch {
    return getSavedEpisodes();
  }
}

/**
 * Search episodes across multiple fields
 */
export function searchEpisodes(
  episodes: SavedEpisode[],
  query: string
): SavedEpisode[] {
  if (!query.trim()) return episodes;

  const lowerQuery = query.toLowerCase();

  return episodes.filter((episode) => {
    const { analysis } = episode;

    // Search title
    if (analysis.videoTitle.toLowerCase().includes(lowerQuery)) return true;

    // Search author
    if (analysis.channelName.toLowerCase().includes(lowerQuery)) return true;

    // Search executive hook core thesis
    if (
      analysis.executiveHook?.toLowerCase().includes(lowerQuery)
    ) return true;

    // Search mental models
    if (
      analysis.mentalModels?.some(
        (model) =>
          model.name.toLowerCase().includes(lowerQuery) ||
          model.description.toLowerCase().includes(lowerQuery) ||
          model.applicability?.some((app) =>
            app.toLowerCase().includes(lowerQuery)
          )
      )
    ) return true;

    return false;
  });
}

/**
 * Export library as JSON file download
 */
export function exportLibraryJSON(episodes: SavedEpisode[]): void {
  if (!isBrowser()) return;

  try {
    const json = JSON.stringify(episodes, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const date = new Date().toISOString().split("T")[0];
    const filename = `mindpulse-library-${date}.json`;

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Failed to export library:", error);
  }
}

/**
 * Import library from JSON file
 * Validates structure and merges with existing episodes (upsert by ID)
 */
export async function importLibraryJSON(file: File): Promise<SavedEpisode[]> {
  if (!isBrowser()) return [];

  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        if (typeof content !== "string") {
          reject(new Error("Invalid file content"));
          return;
        }

        const imported = JSON.parse(content) as SavedEpisode[];

        // Validate basic structure
        if (!Array.isArray(imported)) {
          reject(new Error("Invalid JSON structure: expected array"));
          return;
        }

        // Validate each episode has required fields
        const validEpisodes = imported.filter((ep) => {
          return (
            ep &&
            typeof ep.id === "string" &&
            ep.analysis &&
            typeof ep.analysis.videoId === "string"
          );
        });

        if (validEpisodes.length !== imported.length) {
          console.warn(
            `Skipped ${imported.length - validEpisodes.length} invalid episodes`
          );
        }

        // Merge with existing (upsert by ID)
        const existing = getSavedEpisodes();
        const existingMap = new Map(existing.map((ep) => [ep.id, ep]));

        for (const ep of validEpisodes) {
          existingMap.set(ep.id, ep);
        }

        const merged = Array.from(existingMap.values()).sort(
          (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
        );

        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        resolve(merged);
      } catch (error) {
        reject(new Error(`Failed to parse JSON: ${error}`));
      }
    };

    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });
}

/**
 * Clear entire library (for testing/reset)
 */
export function clearLibrary(): void {
  if (!isBrowser()) return;
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Get storage usage info
 */
export function getStorageInfo(): { count: number; sizeKB: number } {
  if (!isBrowser()) return { count: 0, sizeKB: 0 };

  try {
    const raw = localStorage.getItem(STORAGE_KEY) || "[]";
    const count = JSON.parse(raw).length;
    const sizeKB = Math.round(new Blob([raw]).size / 1024);
    return { count, sizeKB };
  } catch {
    return { count: 0, sizeKB: 0 };
  }
}