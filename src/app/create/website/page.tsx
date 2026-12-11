import type { Metadata } from "next";
import { BriefPage } from "../brief-page";

export const metadata: Metadata = { title: "Website · IntellAte", description: "Brief our studio on a website for your business, from classic to cinematic." };

export default function WebsiteBriefPage() {
  return (
    <BriefPage
      kind="website"
      eyebrow="Website · made by our studio"
      title="A site that works as hard as you do"
      copy="From a clean, fast company site to a cinematic 3D one, like the Northbeam examples. Tell us about the business and what the site should do; we'll reply with ideas and a quote."
      examples={[
        { label: "Classic", href: "https://northbeam-classic.vercel.app" },
        { label: "Bold", href: "https://northbeam-viking.vercel.app" },
        { label: "Cinematic 3D", href: "https://northbeam-cinematic.vercel.app" },
      ]}
      submitLabel="Send my brief for a quote"
      fields={[
        { id: "business", label: "Business name", type: "text", placeholder: "e.g. Northbeam Builders", required: true },
        { id: "what", label: "What you do", type: "textarea", placeholder: "A sentence or two about the business and who it serves", required: true },
        { id: "style", label: "Style", type: "chips", options: ["Classic & fast", "Bold & motion-led", "Cinematic 3D", "Not sure yet"] },
        { id: "pages", label: "Pages", type: "chips", multi: true, options: ["Home", "About", "Services", "Projects / gallery", "Team", "Blog", "Contact", "Careers"] },
        { id: "features", label: "Features", type: "chips", multi: true, options: ["Enquiry forms", "Booking", "Product catalogue", "Urdu & English", "WhatsApp button", "Maps", "Video hero"] },
        { id: "existing", label: "Current website (if any)", type: "text", placeholder: "example.com" },
        { id: "content", label: "Content", type: "chips", options: ["We have text & photos", "We need help with content", "A mix"] },
        { id: "needBy", label: "Needed by", type: "date" },
      ]}
    />
  );
}
