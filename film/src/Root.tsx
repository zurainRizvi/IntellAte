import React from "react";
import { Composition } from "remotion";
import { Launch } from "./Launch";
import { DURATION, FPS } from "./timing";
import { GlanceFilm } from "./chapters/Glance";
import { FeaturesFilm } from "./chapters/Features";
import { MadeYoursFilm } from "./chapters/MadeYours";
import { CinematicsFilm } from "./chapters/Cinematics";
import { IDEAS, ideaComponent } from "./campaign/Ideas";
import { HowToOrder, ImagineIt, MeetIntellAte, NotAPdf, R1_LEN, R2_LEN, R3_LEN, R4_LEN, R5_LEN, WhatGuestsSee } from "./campaign/Reels";

/** Two native renders of the same film: screens (16:9) and phones (9:16). */
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Wide" component={Launch} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Tall" component={Launch} durationInFrames={DURATION} fps={FPS} width={1080} height={1920} />
    {/* Orbit chapter films: 16:9 at 1280×720, 30 fps, looped muted on the site. */}
    <Composition id="Ch3Features" component={FeaturesFilm} durationInFrames={540} fps={30} width={1280} height={720} />
    <Composition id="Ch4MadeYours" component={MadeYoursFilm} durationInFrames={690} fps={30} width={1280} height={720} />
    <Composition id="Ch2Cinematics" component={CinematicsFilm} durationInFrames={480} fps={30} width={1280} height={720} />
    <Composition id="Ch1Glance" component={GlanceFilm} durationInFrames={450} fps={30} width={1280} height={720} />
    {/* Campaign 1: five 9:16 reels for Instagram and Facebook, 1080×1920 at 30 fps, with music. */}
    <Composition id="Reel1Meet" component={MeetIntellAte} durationInFrames={R1_LEN} fps={30} width={1080} height={1920} />
    <Composition id="Reel2NotAPdf" component={NotAPdf} durationInFrames={R2_LEN} fps={30} width={1080} height={1920} />
    <Composition id="Reel3HowToOrder" component={HowToOrder} durationInFrames={R3_LEN} fps={30} width={1080} height={1920} />
    <Composition id="Reel4GuestsSee" component={WhatGuestsSee} durationInFrames={R4_LEN} fps={30} width={1080} height={1920} />
    <Composition id="Reel5ImagineIt" component={ImagineIt} durationInFrames={R5_LEN} fps={30} width={1080} height={1920} />
    {/* Idea loops for the site's Create your own page: screen only, 392×830, muted. */}
    {IDEAS.map((idea, i) => (
      <Composition key={idea.id} id={idea.id} component={ideaComponent(i)} durationInFrames={Math.round(idea.secs * 30)} fps={30} width={392} height={830} />
    ))}
  </>
);
