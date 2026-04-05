import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";

/**
 * End screen with glowing fade-in text "עקבו אחריי לעוד טיפים"
 * Background: deep dark gradient with animated particles.
 */
export const EndScreen: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  // Full fade-in over 20 frames
  const opacity = interpolate(frame, [0, 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Text scale spring
  const scale = spring({
    fps,
    frame,
    config: { damping: 120, stiffness: 60, mass: 1 },
    from: 0.7,
    to: 1,
    durationInFrames: 30,
  });

  // Glow pulse
  const glowIntensity = 20 + 15 * Math.sin((frame / fps) * Math.PI * 1.5);

  // Slow rotation for ring decoration
  const rotation = interpolate(frame, [0, durationInFrames], [0, 60]);

  // Sub-text slide up
  const subOpacity = interpolate(frame, [18, 35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const subTranslate = interpolate(frame, [18, 35], [16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // Follow button pulse
  const btnScale =
    1 + 0.04 * Math.sin((frame / fps) * Math.PI * 2);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(ellipse at 50% 40%, #0d1b2e 0%, #050a14 100%)",
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        direction: "rtl",
        gap: 0,
      }}
    >
      {/* Subtle grid */}
      <svg
        width="100%"
        height="100%"
        style={{ position: "absolute", inset: 0, opacity: 0.4 }}
      >
        <defs>
          <pattern
            id="endgrid"
            width="80"
            height="80"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="rgba(0,180,255,0.06)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#endgrid)" />

        {/* Decorative rings */}
        <g transform="translate(540,940)">
          <circle
            cx="0"
            cy="0"
            r="360"
            fill="none"
            stroke="rgba(0,180,255,0.08)"
            strokeWidth="1"
            strokeDasharray="30 15"
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: "0 0",
            }}
          />
          <circle
            cx="0"
            cy="0"
            r="300"
            fill="none"
            stroke="rgba(120,80,255,0.1)"
            strokeWidth="1"
            strokeDasharray="10 20"
            style={{
              transform: `rotate(${-rotation}deg)`,
              transformOrigin: "0 0",
            }}
          />
        </g>
      </svg>

      {/* Icon area */}
      <div
        style={{
          marginBottom: 48,
          width: 120,
          height: 120,
          borderRadius: "50%",
          background: "rgba(0,180,255,0.1)",
          border: "2px solid rgba(0,180,255,0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 56,
          transform: `scale(${scale})`,
          boxShadow: `0 0 ${glowIntensity}px rgba(0,180,255,0.6), 0 0 ${
            glowIntensity * 2
          }px rgba(0,180,255,0.2)`,
        }}
      >
        🔔
      </div>

      {/* Main headline */}
      <div
        style={{
          transform: `scale(${scale})`,
          textAlign: "center",
          padding: "0 40px",
        }}
      >
        <div
          style={{
            fontFamily: "'Rubik', sans-serif",
            fontSize: 62,
            fontWeight: 900,
            color: "#FFFFFF",
            lineHeight: 1.25,
            textShadow: `0 0 ${glowIntensity}px rgba(0,200,255,0.9), 0 0 ${
              glowIntensity * 2.5
            }px rgba(0,180,255,0.5), 0 4px 16px rgba(0,0,0,0.8)`,
          }}
        >
          עקבו אחריי
        </div>
        <div
          style={{
            fontFamily: "'Rubik', sans-serif",
            fontSize: 62,
            fontWeight: 900,
            color: "#00C8FF",
            lineHeight: 1.25,
            textShadow: `0 0 ${glowIntensity}px rgba(0,200,255,0.9), 0 0 ${
              glowIntensity * 2.5
            }px rgba(0,180,255,0.5)`,
          }}
        >
          לעוד טיפים
        </div>
      </div>

      {/* Sub line */}
      <div
        style={{
          marginTop: 36,
          opacity: subOpacity,
          transform: `translateY(${subTranslate}px)`,
          fontFamily: "'Rubik', sans-serif",
          fontSize: 30,
          fontWeight: 400,
          color: "rgba(255,255,255,0.6)",
          textAlign: "center",
          padding: "0 60px",
          lineHeight: 1.5,
        }}
      >
        תוכן שבועי על טכנולוגיה ויצירה
      </div>

      {/* CTA Button */}
      <div
        style={{
          marginTop: 60,
          opacity: subOpacity,
          transform: `scale(${btnScale})`,
          background: "linear-gradient(135deg, #0070f3 0%, #00c8ff 100%)",
          borderRadius: 60,
          padding: "22px 60px",
          fontFamily: "'Rubik', sans-serif",
          fontSize: 32,
          fontWeight: 700,
          color: "#FFFFFF",
          boxShadow: `0 0 30px rgba(0,200,255,0.5), 0 8px 24px rgba(0,0,0,0.4)`,
          letterSpacing: 1,
        }}
      >
        עקבו עכשיו ↑
      </div>
    </div>
  );
};
