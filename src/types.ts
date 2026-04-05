export interface Subtitle {
  start: number; // seconds from clip start
  end: number;
  text: string; // Hebrew text
}

export interface Clip {
  file: string;        // filename in public/clips/
  duration: number;    // seconds
  subtitles: Subtitle[];
}

export interface VideoData {
  clips: Clip[];
  fps: number;
}
