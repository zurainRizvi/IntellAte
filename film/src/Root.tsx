import React from "react";
import { Composition } from "remotion";
import { Launch } from "./Launch";
import { DURATION, FPS } from "./timing";
import { GlanceFilm } from "./chapters/Glance";
import { FeaturesFilm } from "./chapters/Features";
import { MadeYoursFilm } from "./chapters/MadeYours";
import { CinematicsFilm } from "./chapters/Cinematics";

/** Two native renders of the same film: screens (16:9) and phones (9:16). */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Wide" component={Launch} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Tall" component={Launch} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
    {/* Orbit chapter films: 16:9 at 1280×720, 30 fps, looped muted on the site. */}
    <Composition id="Ch3Features" component={FeaturesFilm} durationInFrames={540} fps={30} width={1280} height={720} />
    <Composition id="Ch4MadeYours" component={MadeYoursFilm} durationInFrames={540} fps={30} width={1280} height={720} />
    <Composition id="Ch2Cinematics" component={CinematicsFilm} durationInFrames={480} fps={30} width={1280} height={720} />
    <Composition id="Ch1Glance" component={GlanceFilm} durationInFrames={450} fps={30} width={1280} height={720} />
  </>
);
