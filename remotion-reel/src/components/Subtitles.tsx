import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";
import { SubtitleEntry } from "../types";

interface SubtitlesProps {
  subtitles: SubtitleEntry[];
  /** Frame offset within the current <Sequence> (0 = first frame of this sequence) */
  frameOffset?: number;
}

/**
 * Animated Hebrew subtitles using Rubik font.
 * Each subtitle line slides up and fades in, then fades out at the end.
 */
export const Subtitles: React.FC<SubtitlesProps> = ({
  subtitles,
  frameOffset = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const absoluteFrame = frame + frameOffset;

  const active = subtitles.filter(
    (s) =>
      absoluteFrame >= s.startFrame &&
      absoluteFrame < s.startFrame + s.durationFrames
  );

  if (active.length === 0) return null;

  return (
    <div
      style={{
        position: "absolute",
        bottom: 120,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        pointerEvents: "none",
        zIndex: 10,
        direction: "rtl",
      }}
    >
      {active.map((sub) => {
        const localFrame = absoluteFrame - sub.startFrame;
        const fadeInFrames = 6;
        const fadeOutFrames = 6;

        const opacity = interpolate(
          localFrame,
          [
            0,
            fadeInFrames,
            sub.durationFrames - fadeOutFrames,
            sub.durationFrames,
          ],
          [0, 1, 1, 0],
          { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
        );

        const translateY = interpolate(
          localFrame,
          [0, fadeInFrames],
          [20, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          }
        );

        return (
          <div
            key={sub.startFrame}
            style={{
              opacity,
              transform: `translateY(${translateY}px)`,
              background: "rgba(0,0,0,0.65)",
              borderRadius: 12,
              padding: "10px 24px",
              maxWidth: "88%",
              textAlign: "center",
              fontFamily: "'Rubik', sans-serif",
              fontSize: 36,
              fontWeight: 700,
              color: "#FFFFFF",
              letterSpacing: 0.5,
              lineHeight: 1.4,
              textShadow: "0 2px 8px rgba(0,0,0,0.8)",
              border: "1.5px solid rgba(255,255,255,0.15)",
              backdropFilter: "blur(6px)",
            }}
          >
            {sub.text}
          </div>
        );
      })}
    </div>
  );
};
