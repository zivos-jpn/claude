import React from "react";
import { AbsoluteFill, Video, useVideoConfig, staticFile } from "remotion";
import { Clip } from "./types";
import { SubtitleDisplay } from "./SubtitleDisplay";

interface VideoClipProps {
  clip: Clip;
  startFrame: number;
}

export const VideoClip: React.FC<VideoClipProps> = ({ clip, startFrame }) => {
  const { width, height } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* Video fills the vertical frame (object-fit cover) */}
      <Video
        src={staticFile(`clips/${clip.file}`)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />

      {/* Gradient overlay at bottom for subtitle readability */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 320,
          background:
            "linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 100%)",
        }}
      />

      {/* Hebrew subtitles */}
      {clip.subtitles.length > 0 && (
        <SubtitleDisplay subtitles={clip.subtitles} clipStartFrame={startFrame} />
      )}
    </AbsoluteFill>
  );
};
