import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { StatusBar } from "../chapters/kit";
import { LetterScreen, LiveScreen, OwnVideoScreen, PhotoStoryScreen, SongScreen, TourScreen, VoiceScreen } from "./screens";
import { p } from "./look";

/**
 * Screen-only loops of each idea for the site's Create your own page.
 * 392 × 830 (the screens' 490-wide design at 0.8), muted, fading through black
 * at the loop point. The site shows them inside its own phone frame.
 */
const Loop: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const o = Math.min(p(f, 0, 10), 1 - p(f, durationInFrames - 12, durationInFrames));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 490, height: 1037, transform: "scale(0.8)", transformOrigin: "0 0", opacity: o, overflow: "hidden" }}>
        <StatusBar />
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const IDEAS = [
  { id: "IdeaLive", file: "live-stream", secs: 7, node: <LiveScreen /> },
  { id: "IdeaVoice", file: "voice-note", secs: 8.4, node: <VoiceScreen /> },
  { id: "IdeaFilm", file: "your-film", secs: 6, node: <OwnVideoScreen /> },
  { id: "IdeaPhotos", file: "photo-story", secs: 6.4, node: <PhotoStoryScreen /> },
  { id: "IdeaSong", file: "your-song", secs: 6, node: <SongScreen /> },
  { id: "IdeaLetter", file: "letter", secs: 7, node: <LetterScreen /> },
  { id: "IdeaTour", file: "3d-world", secs: 8, node: <TourScreen /> },
] as const;

export const ideaComponent = (i: number): React.FC => () => <Loop>{IDEAS[i].node}</Loop>;
