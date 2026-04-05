import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export const MyVideo = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const opacity = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: 'clamp' });
  const scale = interpolate(frame, [0, 30], [0.8, 1], { extrapolateRight: 'clamp' });

  const progress = frame / durationInFrames;
  const hue = interpolate(progress, [0, 1], [200, 280]);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, hsl(${hue}, 70%, 20%), hsl(${hue + 60}, 70%, 10%))`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          opacity,
          transform: `scale(${scale})`,
          textAlign: 'center',
        }}
      >
        <h1
          style={{
            fontSize: 80,
            color: 'white',
            fontFamily: 'sans-serif',
            fontWeight: 'bold',
            margin: 0,
          }}
        >
          Hello, Remotion!
        </h1>
        <p
          style={{
            fontSize: 30,
            color: 'rgba(255,255,255,0.8)',
            fontFamily: 'sans-serif',
            marginTop: 20,
          }}
        >
          Frame {frame} / {durationInFrames}
        </p>
      </div>
    </AbsoluteFill>
  );
};
