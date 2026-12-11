import type { Metadata } from "next";
import Link from "next/link";
import {
  getCategories,
  getComparison,
  getFaqs,
  getLaunchEnds,
  getNavigation,
  getProfile,
  getSteps,
  getTiers,
  getVisibleDesigns,
} from "@/content";
import { DesignCard } from "@/components/design-card";
import { JourneyTimeline } from "@/components/journey-timeline";
import { BootAttributes, PauseMotionButton } from "@/components/motion-controls";
import { SceneMount } from "@/components/scene-mount";
import { LaunchIntro, ReplayIntroButton } from "@/components/intro/launch-intro";
import { OrbitStory } from "@/components/orbit-story";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { CinematicFeature } from "@/components/store/cinematic-feature";
import { HeroPhone } from "@/components/store/hero-phone";
import { Comparison, FaqList, Features, Imagine, Packages, SectionHead, Steps } from "@/components/store/sections";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const profile = getProfile();
  const heroPhone = getVisibleDesigns({ heroPhone: true });
  const categories = getCategories();
  const all = getVisibleDesigns();
  const fresh = all.filter((d) => d.isNew && !d.showcase && d.category !== "cinematic").slice(0, 6);
  const cinematics = all.filter((d) => d.category === "cinematic");

  return (
    <>
      <LaunchIntro />
      <BootAttributes />
      <SiteHeader profile={profile} navigation={getNavigation()} animateLogo />
      <main id="main">
        <section id="journey" className="stage" aria-labelledby="hero-title">
          <div className="stage-view">
            <div className="stage-backdrop" aria-hidden="true">
              <SceneMount />
            </div>

            <div className="hero" data-hero>
              <p className="hero-brand">{profile.brand}</p>
              <p className="hero-tagline">{profile.tagline}</p>
              <h1 id="hero-title" className="hero-title">
                {profile.headline}
              </h1>
              <p className="hero-support">{profile.supporting}</p>
              <div className="hero-actions">
                <Link href="/invitations" className="btn btn-primary">
                  Browse the collection
                </Link>
                <Link href="#try" className="btn btn-ghost">
                  Try one live
                </Link>
              </div>
            </div>

            <p className="scroll-hint" data-scroll-hint aria-hidden="true">
              Scroll to orbit
            </p>

            <div className="stage-controls live-only">
              <ReplayIntroButton className="text-control" />
              <PauseMotionButton className="text-control" />
            </div>

            <div className="card-slot" role="group" aria-label="Why IntellAte">
              <OrbitStory />
            </div>
          </div>
        </section>

        <section id="try" className="sf-section" aria-labelledby="try-title">
          <SectionHead
            id="try-title"
            eyebrow="Try it on a phone"
            title="Open a real invitation"
            lead="No screenshots. Every design below is the actual card your guests receive — press play, hear the music, scratch the date."
          />
          <HeroPhone designs={heroPhone} />
        </section>

        {cinematics.length > 0 && (
          <section id="cinematics" className="sf-section" aria-labelledby="cinematics-title">
            <SectionHead
              id="cinematics-title"
              eyebrow="Cinematics"
              title="Don't just send it. Let them walk in."
              lead="Real-time 3D worlds your guests and clients explore themselves: a wedding told night by night, an office you can fly into. Built to order."
            />
            <div className="sf-cine-list">
              {cinematics.map((d, i) => (
                <CinematicFeature key={d.slug} design={d} index={i} />
              ))}
            </div>
          </section>
        )}

        <section className="sf-section" aria-labelledby="occasions-title">
          <SectionHead id="occasions-title" eyebrow="For every occasion" title="One studio, every celebration" />
          <ul className="sf-cats">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/invitations?category=${c.slug}`} className="sf-cat">
                  <span className="sf-cat-title">{c.title}</span>
                  <span className="sf-cat-blurb">{c.blurb}</span>
                  <span className="sf-cat-count">{all.filter((d) => d.category === c.slug).length} designs →</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {fresh.length > 0 && (
          <section className="sf-section" aria-labelledby="new-title">
            <SectionHead id="new-title" eyebrow="New this season" title="Fresh from the studio" />
            <div className="design-grid design-grid-row">
              {fresh.map((d) => (
                <DesignCard key={d.slug} design={d} />
              ))}
            </div>
            <div className="hero-actions sf-center-row">
              <Link href="/invitations" className="btn btn-ghost">
                See all {all.length} designs
              </Link>
            </div>
          </section>
        )}

        <section className="sf-section" aria-labelledby="compare-title">
          <SectionHead
            id="compare-title"
            eyebrow="Why digital"
            title="More than a card. Less than you think."
            lead="Paper is beautiful and slow. A PDF is fast and forgettable. An IntellAte invitation is both beautiful and instant."
          />
          <Comparison data={getComparison()} />
        </section>

        <section className="sf-section" aria-labelledby="features-title">
          <SectionHead id="features-title" eyebrow="Inside every card" title="Everything your guests need, in one link" />
          <Features />
        </section>

        <section id="imagine" className="sf-section" aria-labelledby="imagine-title">
          <SectionHead
            id="imagine-title"
            eyebrow="Add anything"
            title="If you can imagine it, it can be in your card"
            lead="Photos, videos, GIFs, voice notes and more. Bring your own memories, and we build them into the invitation."
          />
          <Imagine />
        </section>

        <section id="how" className="sf-section" aria-labelledby="how-title">
          <SectionHead id="how-title" eyebrow="How it works" title="From first tap to WhatsApp in three steps" />
          <Steps steps={getSteps()} />
        </section>

        <section id="packages" className="sf-section" aria-labelledby="packages-title">
          <SectionHead id="packages-title" eyebrow="Packages" title="Pick the experience, not the paper" />
          <Packages tiers={getTiers()} launchEnds={getLaunchEnds()} />
        </section>

        <section id="faq" className="sf-section sf-narrow" aria-labelledby="faq-title">
          <SectionHead id="faq-title" eyebrow="Questions" title="Good to know" />
          <FaqList faqs={getFaqs()} />
        </section>

        <section className="closing closing-centered" aria-labelledby="closing-title">
          <h2 id="closing-title" className="closing-title">
            {profile.promise}
          </h2>
          <p className="closing-copy">Start from any design and make it yours — or bring us an idea nobody has seen before.</p>
          <div className="hero-actions">
            <Link href="/invitations" className="btn btn-primary">
              Choose a design
            </Link>
            <Link href="/create" className="btn btn-ghost">
              Create your own
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter profile={profile} />
      <JourneyTimeline />
    </>
  );
}
