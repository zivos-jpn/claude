import React from "react";
import { Composition } from "remotion";
import { Reel, getTotalFrames } from "./Reel";

export const Root: React.FC = () => {
  const fps = 30;
  const totalFrames = getTotalFrames();

  return (
    <Composition
      id="Reel"
      component={Reel}
      durationInFrames={totalFrames}
      fps={fps}
      width={1080}
      height={1920}
    />
  );
};
