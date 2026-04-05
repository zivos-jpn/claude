import React from "react";
import { useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";
import { Subtitle } from "./types";

interface SubtitleDisplayProps {
  subtitles: Subtitle[];
  clipStartFrame: number;
}

export const SubtitleDisplay: React.FC<SubtitleDisplayProps> = ({
  subtitles,
  clipStartFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // frame relative to clip start
  const clipFrame = frame - clipStartFrame;
  const currentTimeSec = clipFrame / fps;

  // Find active subtitle
  const active = subtitles.find(
    (s) => currentTimeSec >= s.start && currentTimeSec <= s.end
  );

  if (!active) return null;

  const duration = active.end - active.start;
  const elapsed = currentTimeSec - active.start;

  // Fade in first 0.2s, fade out last 0.2s
  const fadeInDuration = Math.min(0.2, duration * 0.15);
  const fadeOutDuration = Math.min(0.2, duration * 0.15);

  const opacity = interpolate(
    elapsed,
    [0, fadeInDuration, duration - fadeOutDuration, duration],
    [0, 1, 1, 0],
    { easing: Easing.ease, extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const translateY = interpolate(elapsed, [0, fadeInDuration], [20, 0], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        bottom: 120,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "0 40px",
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.72)",
          borderRadius: 16,
          padding: "14px 28px",
          maxWidth: "90%",
          textAlign: "center",
          direction: "rtl",
        }}
      >
        <span
          style={{
            fontFamily: "'Heebo', 'Arial Hebrew', 'Arial', sans-serif",
            fontSize: 52,
            fontWeight: 700,
            color: "#FFFFFF",
            lineHeight: 1.4,
            textShadow: "0 2px 8px rgba(0,0,0,0.8)",
            direction: "rtl",
            unicodeBidi: "embed",
          }}
        >
          {active.text}
        </span>
      </div>
    </div>
  );
};
