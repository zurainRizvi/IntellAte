import type { Metadata } from "next";
import { BriefPage } from "../brief-page";

export const metadata: Metadata = { title: "Cinematic 3D invitation · IntellAte", description: "Brief our studio on a cinematic 3D invitation your guests walk through." };

export default function CinematicBriefPage() {
  return (
    <BriefPage
      kind="cinematic"
      eyebrow="Cinematic 3D · made by our studio"
      title="A world your guests walk through"
      copy="Like Lantern Journey: guests scroll through your venues and events in real-time 3D, and it ends with your names. Tell us the story; we design it with you and send a quote."
      examples={[{ label: "Lantern Journey", href: "https://lantern-journey.vercel.app" }]}
      submitLabel="Send my brief for a quote"
      fields={[
        { id: "name", label: "Whose celebration?", type: "text", placeholder: "e.g. Amal & Hadi", required: true },
        { id: "occasion", label: "Occasion", type: "chips", options: ["Wedding", "Nikah", "Engagement", "Anniversary", "Birthday", "Business event"] },
        { id: "events", label: "Events to include", type: "chips", multi: true, options: ["Mehndi", "Baraat", "Walima", "Nikah", "Dholki", "Reception", "Other"] },
        { id: "firstDate", label: "First event date", type: "date" },
        { id: "places", label: "Places and moments", type: "textarea", placeholder: "A real venue, your home, or a place that doesn't exist yet. What guests walk through, moments that matter to you…" },
        { id: "mood", label: "Feeling", type: "chips", multi: true, options: ["Royal", "Dreamy", "Traditional", "Modern", "Playful", "Calm"] },
        { id: "colours", label: "Colours you love", type: "text", placeholder: "e.g. deep maroon and antique gold" },
        { id: "extras", label: "Would you like", type: "chips", multi: true, options: ["Ambient sound", "Your names in lanterns", "RSVP inside", "Urdu & English", "Characters", "Live stream", "Voice notes", "Your own videos", "Something we dream up together"] },
        { id: "needBy", label: "Needed by", type: "date", hint: "3D work usually takes a few weeks. We'll confirm timing with you." },
      ]}
    />
  );
}
