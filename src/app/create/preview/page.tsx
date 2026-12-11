import type { Metadata } from "next";
import { LiveCard } from "@/components/live-card";
import { composeCard, starterRecipe } from "@/editor/recipe";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

/** The editor's phone: starts with a sample card, then shows each draft the editor posts. */
export default function CreatePreviewPage() {
  const { config } = composeCard(starterRecipe("nikah"));
  return <LiveCard initial={config} embed live />;
}
