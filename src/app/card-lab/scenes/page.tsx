import type { Metadata } from "next";
import { sceneKind } from "@/engine/schema";
import { SceneLab } from "./scene-lab";

export const metadata: Metadata = {
  title: "Scene lab · IntellAte",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function SceneLabPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const kind = sceneKind.safeParse(one(sp.scene));
  const slot = one(sp.slot);
  return (
    <SceneLab
      initialScene={kind.success && kind.data !== "video" ? kind.data : "lineart-arch"}
      initialSlot={slot === "hero" || slot === "event" ? slot : "opening"}
      initialPalette={one(sp.palette)}
      initialEvent={Number(one(sp.ev) ?? 0) || 0}
      initialReduced={one(sp.reduced) === "1"}
      initialPlaying={one(sp.paused) !== "1"}
      bare={one(sp.bare) === "1"}
    />
  );
}
