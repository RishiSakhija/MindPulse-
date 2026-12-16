/**
 * MindPulse — POST /api/process
 * YouTube URL → Metadata + Transcript → Gemini 3.5 Flash-Lite → SavedEpisode
 */

import { NextRequest, NextResponse } from 'next/server';
import { YoutubeTranscript } from 'youtube-transcript';
import { analyzeTranscript, createSavedEpisode } from '@/lib/gemini';

/**
 * Extract 11-character YouTube Video ID from various URL formats
 * Supports: youtube.com/watch?v=, youtu.be/, youtube.com/embed/, youtube.com/shorts/, youtube.com/live/
 */
function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/, // Bare video ID
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match?.[1]) return match[1];
    if (match?.[0] && match[0].length === 11 && /^[a-zA-Z0-9_-]{11}$/.test(match[0])) {
      return match[0];
    }
  }
  return null;
}

/**
 * Fetch video metadata via YouTube oEmbed (no API key required)
 * Returns title, author_name, thumbnail_url
 */
async function fetchVideoMetadata(videoId: string): Promise<{
  title: string;
  author: string;
  thumbnailUrl: string;
}> {
  const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;

  const response = await fetch(oembedUrl, {
    headers: { 'User-Agent': 'MindPulse/1.0' },
    cache: 'no-store',
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Video not found or private');
    }
    throw new Error(`YouTube oEmbed failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json() as {
    title: string;
    author_name: string;
    thumbnail_url: string;
  };

  const maxResThumb = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
  const thumbnailUrl = data.thumbnail_url || maxResThumb;

  return {
    title: data.title,
    author: data.author_name,
    thumbnailUrl,
  };
}

/**
 * Calculate video duration in minutes from transcript segments
 * youtube-transcript returns offset in milliseconds
 */
function calculateDurationMinutes(transcriptSegments: Array<{ text: string; offset: number; duration: number }>): number {
  if (!transcriptSegments || transcriptSegments.length === 0) return 0;

  const lastSegment = transcriptSegments[transcriptSegments.length - 1];
  // offset is in milliseconds from youtube-transcript
  const lastOffsetMs = lastSegment.offset;
  const lastDurationMs = lastSegment.duration || 0;
  const totalMs = lastOffsetMs + lastDurationMs;
  const totalMinutes = Math.max(1, Math.round(totalMs / 60000)); // Convert ms to minutes, min 1

  return totalMinutes;
}

/**
 * Fetch and clean transcript via youtube-transcript
 * Returns both cleaned text and duration in minutes
 */
async function fetchTranscript(videoId: string): Promise<{ text: string; durationMinutes: number }> {
  try {
    const transcriptSegments = await YoutubeTranscript.fetchTranscript(videoId);

    if (!transcriptSegments || transcriptSegments.length === 0) {
      throw new Error('Transcript is empty');
    }

    // Calculate duration from segments
    const durationMinutes = calculateDurationMinutes(transcriptSegments);

    // Join segments with space, decode common HTML entities
    const rawText = transcriptSegments
      .map((seg) => seg.text)
      .join(' ')
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return { text: rawText, durationMinutes };
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.includes('disabled') || error.message.includes('unavailable')) {
        throw new Error('Transcript unavailable: disabled, private, or age-restricted video');
      }
      if (error.message.includes('Could not find')) {
        throw new Error('No transcript found for this video');
      }
    }
    throw new Error(`Transcript fetch failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * POST /api/process
 * Body: { url: string }
 * Returns: SavedEpisode (200) or error (400/422/500)
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const startTime = Date.now();

  try {
    // 1. Parse and validate request body
    let body: { url?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON body. Expected { "url": "https://youtube.com/..." }' },
        { status: 400 }
      );
    }

    const { url } = body;
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'Missing required field: url (YouTube video URL)' },
        { status: 400 }
      );
    }

    // 2. Extract video ID
    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: 'Invalid YouTube URL. Supported formats: youtube.com/watch?v=, youtu.be/, youtube.com/embed/, youtube.com/shorts/, youtube.com/live/' },
        { status: 400 }
      );
    }

    // 3. Fetch metadata & transcript in parallel
    const [metadata, transcriptResult] = await Promise.all([
      fetchVideoMetadata(videoId),
      fetchTranscript(videoId),
    ]);

    const { text: transcript, durationMinutes } = transcriptResult;

    // 4. Call Gemini analysis
    const analysis = await analyzeTranscript(transcript, metadata.title, metadata.author);

    // 5. Attach real video duration to analysis
    analysis.durationSeconds = durationMinutes * 60;
    analysis.videoId = videoId;
    analysis.videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

    // 6. Create complete SavedEpisode with real duration
    const savedEpisode = createSavedEpisode(
      analysis,
      videoId,
      url,
      metadata.title,
      metadata.author
    );

    const totalTimeMs = Date.now() - startTime;
    console.log(`[API] Processed ${videoId} in ${totalTimeMs}ms (${durationMinutes} min video)`);

    return NextResponse.json(savedEpisode, { status: 200 });
  } catch (error) {
    const totalTimeMs = Date.now() - startTime;
    console.error(`[API] Error after ${totalTimeMs}ms:`, error);

    if (error instanceof Error) {
      const message = error.message;

      // 422 Unprocessable Entity - transcript unavailable, private video, etc.
      if (
        message.includes('Transcript unavailable') ||
        message.includes('No transcript found') ||
        message.includes('Transcript is empty') ||
        message.includes('Video not found or private') ||
        message.includes('age-restricted')
      ) {
        return NextResponse.json({ error: message }, { status: 422 });
      }

      // 400 Bad Request - invalid API key
      if (message.includes('GEMINI_API_KEY') || message.includes('API key')) {
        return NextResponse.json(
          { error: 'AI service misconfigured. Contact administrator.' },
          { status: 500 }
        );
      }

      // 429 / 503 - quota exceeded
      if (message.includes('quota exceeded') || message.includes('429')) {
        return NextResponse.json(
          { error: 'AI service temporarily unavailable. Please try again in a moment.' },
          { status: 503 }
        );
      }

      // 500 - Gemini analysis failed
      if (message.includes('Gemini analysis failed') || message.includes('Gemini returned')) {
        return NextResponse.json(
          { error: 'Failed to analyze transcript. The content may be too long or complex.' },
          { status: 500 }
        );
      }
    }

    // Generic 500
    return NextResponse.json(
      { error: 'Internal server error. Please try again.' },
      { status: 500 }
    );
  }
}

// Explicitly mark as dynamic (no static generation)
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs'; // Use Node.js runtime for youtube-transcript