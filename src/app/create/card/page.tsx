import type { Metadata } from "next";
import { getNavigation, getProfile, getVisibleDesigns } from "@/content";
import { SiteHeader } from "@/components/site-header";
import { CardEditor } from "./editor";

export const metadata: Metadata = {
  title: "Design your invitation · IntellAte",
  description: "Design a digital invitation on a live phone preview: words in English and Urdu, colours, type, motion and music.",
};

export default function CreateCardPage() {
  const profile = getProfile();
  const designs = getVisibleDesigns().filter((d) => d.engine === "noor");
  return (
    <>
      <SiteHeader profile={profile} navigation={getNavigation()} ctaHref="/invitations" ctaLabel="Browse designs" />
      <main id="main" className="cx-main">
        <CardEditor designs={designs} />
      </main>
    </>
  );
}
