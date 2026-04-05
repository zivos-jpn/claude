import React from "react";
import {
  Composition,
  AbsoluteFill,
  Sequence,
  Audio,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
} from "remotion";
import { VideoClip } from "./components/VideoClip";
import { Subtitles } from "./components/Subtitles";
import { BRoll } from "./components/BRoll";
import { EndScreen } from "./components/EndScreen";
import { ReelProps } from "./types";

// ─── Google Font loader (Rubik) ─────────────────────────────────────────────
// Remotion injects this at render time via staticFile or <link> in the HTML.
// For Studio preview we add it via a style tag.
const fontStyle = `
  @import url('https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700;900&display=swap');
`;

// ─── Default composition data ────────────────────────────────────────────────
// Edit this to match your actual video.  Each segment maps to a clip from the
// source file; silent gaps are simply not included.
const DEFAULT_SEGMENTS = [
  // Clip 1 – talking (zoom-in + subtitles)
  {
    srcStart: 2.0,   // skip 2 s silence at the start
    duration: 6.5,
    zoomIn: true,
    subtitles: [
      { text: "שלום לכולם! 👋", startFrame: 0, durationFrames: 50 },
      { text: "היום אני אראה לכם טיפ מגניב", startFrame: 55, durationFrames: 55 },
      { text: "שישנה את האופן שבו אתם עובדים", startFrame: 115, durationFrames: 55 },
      { text: "עם Remotion 🚀", startFrame: 175, durationFrames: 45 },
    ],
  },
  // B-roll 1 – between clips (1 second / 30 frames)
  null,
  // Clip 2 – talking (zoom-in + subtitles)
  {
    srcStart: 10.0,
    duration: 7.0,
    zoomIn: true,
    subtitles: [
      { text: "כל הלוגיקה של הסרטון", startFrame: 0, durationFrames: 55 },
      { text: "כתובה ב-TypeScript 💻", startFrame: 60, durationFrames: 55 },
      { text: "ואפשר לשלוט על כל פריים", startFrame: 120, durationFrames: 55 },
      { text: "בדיוק מלא! ✨", startFrame: 178, durationFrames: 45 },
    ],
  },
  // B-roll 2
  null,
  // Clip 3 – talking (zoom-in + subtitles)
  {
    srcStart: 19.5,
    duration: 6.0,
    zoomIn: true,
    subtitles: [
      { text: "זה כלי עוצמתי מאוד", startFrame: 0, durationFrames: 50 },
      { text: "ליוצרי תוכן ומפתחים", startFrame: 55, durationFrames: 55 },
      { text: "שרוצים לאוטמט את תהליך", startFrame: 115, durationFrames: 50 },
      { text: "עריכת הווידאו שלהם 🎬", startFrame: 170, durationFrames: 50 },
    ],
  },
] as (Parameters<typeof VideoClip>[0]["segment"] | null)[];

const BROLL_DURATION_FRAMES = 30; // 1 second at 30 fps
const END_SCREEN_FRAMES = 60;     // 2 seconds at 30 fps
const FPS = 30;

/** Calculate the total duration based on segments */
function totalFrames(
  segments: (Parameters<typeof VideoClip>[0]["segment"] | null)[]
): number {
  let total = 0;
  for (const seg of segments) {
    if (seg === null) {
      total += BROLL_DURATION_FRAMES;
    } else {
      total += Math.round(seg.duration * FPS);
    }
  }
  total += END_SCREEN_FRAMES;
  return total;
}

// ─── Main reel composition ───────────────────────────────────────────────────
const ReelVideo: React.FC<ReelProps> = ({
  videoSrc,
  musicSrc,
  musicVolume = 0.15,
  segments,
}) => {
  const { fps } = useVideoConfig();
  let cursor = 0;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <style>{fontStyle}</style>

      {/* Background music */}
      {musicSrc && (
        <Audio src={musicSrc} volume={musicVolume} />
      )}

      {/* Render all segments and B-rolls */}
      {segments.map((seg, i) => {
        if (seg === null) {
          // B-roll
          const from = cursor;
          cursor += BROLL_DURATION_FRAMES;
          return (
            <Sequence key={`broll-${i}`} from={from} durationInFrames={BROLL_DURATION_FRAMES}>
              <BRoll />
            </Sequence>
          );
        } else {
          // Video clip
          const clipFrames = Math.round(seg.duration * fps);
          const from = cursor;
          cursor += clipFrames;
          return (
            <Sequence key={`clip-${i}`} from={from} durationInFrames={clipFrames}>
              <AbsoluteFill>
                <VideoClip segment={seg} videoSrc={videoSrc} />
                {seg.subtitles && seg.subtitles.length > 0 && (
                  <Subtitles subtitles={seg.subtitles} />
                )}
              </AbsoluteFill>
            </Sequence>
          );
        }
      })}

      {/* End screen */}
      <Sequence from={cursor} durationInFrames={END_SCREEN_FRAMES}>
        <EndScreen />
      </Sequence>
    </AbsoluteFill>
  );
};

// ─── Compositions registry ───────────────────────────────────────────────────
export const RemotionRoot: React.FC = () => {
  const validSegments = DEFAULT_SEGMENTS.filter(
    (s): s is NonNullable<typeof s> => s !== null
  );
  const allSegments = DEFAULT_SEGMENTS;
  const duration = totalFrames(allSegments);

  return (
    <>
      <Composition
        id="ReelComposition"
        component={ReelVideo as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={duration}
        fps={FPS}
        width={1080}   // 9:16 portrait
        height={1920}
        defaultProps={{
          videoSrc: "./public/input.mp4",
          musicSrc: "./public/music.mp3",
          musicVolume: 0.15,
          segments: allSegments,
        }}
      />
    </>
  );
};
