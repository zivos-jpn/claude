import React from "react";
import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";

/**
 * Futuristic B-roll transition animation displayed between video segments.
 * Renders animated geometric shapes, scan lines, and glowing grid lines.
 */
export const BRoll: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const progress = frame / durationInFrames;

  // Entrance / exit fade
  const opacity = interpolate(
    frame,
    [0, 6, durationInFrames - 6, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Rotating outer ring
  const rotation = interpolate(frame, [0, durationInFrames], [0, 180]);

  // Pulsing glow scale
  const pulse = 1 + 0.06 * Math.sin((frame / fps) * Math.PI * 3);

  // Horizontal scan line sweep
  const scanY = interpolate(frame, [0, durationInFrames], [-10, 110]);

  // Particle positions (6 particles)
  const particles = Array.from({ length: 6 }, (_, i) => ({
    x: 50 + 38 * Math.cos((i / 6) * Math.PI * 2 + (frame / fps) * 1.2),
    y: 50 + 38 * Math.sin((i / 6) * Math.PI * 2 + (frame / fps) * 1.2),
    r: 4 + 3 * Math.sin((frame / fps) * 2 + i),
    opacity: 0.5 + 0.5 * Math.abs(Math.sin((frame / fps) * 1.5 + i * 0.8)),
  }));

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(ellipse at 50% 50%, #0a0e1a 0%, #000510 100%)",
        opacity,
        overflow: "hidden",
      }}
    >
      {/* Grid background */}
      <svg
        width="100%"
        height="100%"
        style={{ position: "absolute", inset: 0 }}
      >
        <defs>
          <pattern
            id="grid"
            width="60"
            height="60"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 60 0 L 0 0 0 60"
              fill="none"
              stroke="rgba(0,220,255,0.07)"
              strokeWidth="1"
            />
          </pattern>
          <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00dcff" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#00dcff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        <rect width="100%" height="100%" fill="url(#centerGlow)" />

        {/* Scan line */}
        <rect
          x="0"
          y={`${scanY}%`}
          width="100%"
          height="3"
          fill="rgba(0,220,255,0.4)"
          style={{ filter: "blur(2px)" }}
        />

        {/* Rotating outer ring */}
        <g transform="translate(540, 960)">
          <circle
            cx="0"
            cy="0"
            r="280"
            fill="none"
            stroke="rgba(0,220,255,0.2)"
            strokeWidth="1.5"
            strokeDasharray="20 10"
            style={{
              transform: `rotate(${rotation}deg)`,
              transformOrigin: "0 0",
            }}
          />
          <circle
            cx="0"
            cy="0"
            r="220"
            fill="none"
            stroke="rgba(100,80,255,0.3)"
            strokeWidth="1"
            strokeDasharray="8 16"
            style={{
              transform: `rotate(${-rotation * 1.5}deg)`,
              transformOrigin: "0 0",
            }}
          />

          {/* Core glow */}
          <circle
            cx="0"
            cy="0"
            r={`${140 * pulse}`}
            fill="none"
            stroke="rgba(0,220,255,0.5)"
            strokeWidth="2"
          />
          <circle cx="0" cy="0" r="80" fill="rgba(0,30,60,0.9)" />
          <circle cx="0" cy="0" r="60" fill="rgba(0,180,255,0.08)" />

          {/* Center text */}
          <text
            x="0"
            y="14"
            textAnchor="middle"
            fill="rgba(0,220,255,0.9)"
            fontSize="28"
            fontFamily="'Rubik', monospace"
            fontWeight="700"
            letterSpacing="4"
          >
            {">_"}
          </text>

          {/* Orbiting particles */}
          {particles.map((p, i) => (
            <circle
              key={i}
              cx={`${p.x - 50}%`}
              cy={`${p.y - 50}%`}
              r={p.r}
              fill="#00dcff"
              opacity={p.opacity}
            />
          ))}
        </g>

        {/* Corner brackets */}
        {[
          { x: 40, y: 40 },
          { x: 1040, y: 40 },
          { x: 40, y: 1880 },
          { x: 1040, y: 1880 },
        ].map((pos, i) => {
          const sx = i % 2 === 0 ? 1 : -1;
          const sy = i < 2 ? 1 : -1;
          return (
            <g key={i} transform={`translate(${pos.x}, ${pos.y})`}>
              <line
                x1="0"
                y1="0"
                x2={`${sx * 40}`}
                y2="0"
                stroke="rgba(0,220,255,0.7)"
                strokeWidth="3"
              />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2={`${sy * 40}`}
                stroke="rgba(0,220,255,0.7)"
                strokeWidth="3"
              />
            </g>
          );
        })}
      </svg>

      {/* Hebrew label */}
      <div
        style={{
          position: "absolute",
          bottom: "12%",
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: "'Rubik', sans-serif",
          fontSize: 28,
          fontWeight: 500,
          color: "rgba(0,220,255,0.75)",
          letterSpacing: 6,
          direction: "rtl",
          textShadow: "0 0 20px rgba(0,220,255,0.8)",
        }}
      >
        ● המשך בקרוב ●
      </div>
    </div>
  );
};
