import React from "react";
import {
  OffthreadVideo,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
} from "remotion";
import { VideoSegment } from "../types";

interface VideoClipProps {
  segment: VideoSegment;
  videoSrc: string;
}

/**
 * Renders a single video segment with optional zoom-in effect.
 * Zoom gradually scales the clip to `zoomScale` over 20 frames then holds.
 */
export const VideoClip: React.FC<VideoClipProps> = ({ segment, videoSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const zoomScale = segment.zoomScale ?? 1.15;

  const scale = segment.zoomIn
    ? spring({
        fps,
        frame,
        config: { damping: 200, stiffness: 80, mass: 0.8 },
        from: 1,
        to: zoomScale,
        durationInFrames: 20,
      })
    : 1;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <OffthreadVideo
        src={videoSrc}
        startFrom={Math.round(segment.srcStart * fps)}
        endAt={Math.round((segment.srcStart + segment.duration) * fps)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: `scale(${scale})`,
          transformOrigin: "center center",
        }}
      />
    </div>
  );
};
