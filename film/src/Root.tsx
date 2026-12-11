import React from "react";
import { Composition } from "remotion";
import { Launch } from "./Launch";
import { DURATION, FPS } from "./timing";

/** Two native renders of the same film: screens (16:9) and phones (9:16). */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Wide" component={Launch} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Tall" component={Launch} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
  </>
);
