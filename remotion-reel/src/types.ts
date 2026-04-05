export interface SubtitleEntry {
  text: string;
  startFrame: number;
  durationFrames: number;
}

export interface VideoSegment {
  /** Start time in the source video (seconds) */
  srcStart: number;
  /** Duration of this segment (seconds) */
  duration: number;
  /** Whether to apply zoom-in while talking */
  zoomIn?: boolean;
  /** Zoom scale factor (default 1.15) */
  zoomScale?: number;
  /** Subtitles shown during this segment */
  subtitles?: SubtitleEntry[];
}

export interface ReelProps {
  /** Path to the source video file (relative to /public or absolute) */
  videoSrc: string;
  /** Optional background music path (relative to /public) */
  musicSrc?: string;
  /** Music volume 0-1 (default 0.15) */
  musicVolume?: number;
  /** List of video segments to include (silent parts are simply omitted) */
  segments: VideoSegment[];
}
