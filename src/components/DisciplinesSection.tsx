import type { KeyboardEvent } from 'react';
import { IMAGES, type DetailKey } from '../data/rymaeData';
import { ComicImage } from './ComicImage';
import { ComicReveal } from './ComicReveal';

interface DisciplinesSectionProps {
  onSelectDetail: (key: DetailKey) => void;
}

export function DisciplinesSection({ onSelectDetail }: DisciplinesSectionProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>, key: DetailKey) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectDetail(key);
    }
  };

  return (
    <section
      id="disciplines"
      className="bg-comic-white text-ink-black py-16 lg:py-20 px-4 lg:px-8 border-b-4 border-ink-black"
    >
      <div className="max-w-[1440px] mx-auto">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8 px-2">
          <div>
            <span className="inline-block font-label text-label-sm uppercase bg-ink-black text-[var(--neon-primary)] px-3 py-1 mb-2">
              CHAPTER 02 // SIX PRACTICAL CAPABILITIES
            </span>
            <h2 className="font-display text-display-lg-mobile sm:text-display-lg uppercase text-ink-black">
              WHAT WE ACTUALLY BUILD.
            </h2>
          </div>
          <p className="font-body text-body-md text-ink-black border-l-4 border-[var(--neon-primary)] bg-ink-black/5 py-1.5 pl-4 pr-3 max-w-md">
            Six focused services—combining practical AI, creative identity, packaging, kiosks, and
            web engineering.
          </p>
        </div>

        <div className="bg-comic-white p-2 sm:p-4 flex flex-col gap-5">
          {/* ROW 1: 01 NEXUS + 02 NODE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* 01 NEXUS */}
            <ComicReveal reveal="slash-left" className="lg:col-span-7">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('nexus')}
                onKeyDown={(e) => handleKeyDown(e, 'nexus')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-tl h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-[var(--neon-tertiary)] lg:comic-poly-tl h-full relative overflow-hidden p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center min-h-[420px]">
                  <div className="halftone-dark absolute inset-0 opacity-20 pointer-events-none" />
                  <div className="sm:col-span-7 relative z-10 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-ink-black text-[var(--neon-primary)] px-2.5 py-1">
                        01 — NEXUS
                      </span>
                      <span className="font-label text-label-sm uppercase bg-comic-white text-ink-black px-2 py-1 border-2 border-ink-black">
                        MULTI-AGENT AI SYSTEMS
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-ink-black">
                      SPECIALISED AGENTS THAT WORK TOGETHER.
                    </h3>
                    <p className="font-body text-body-md text-ink-black border-l-4 border-ink-black pl-3.5">
                      Collaborating AI agents for operations, research, customer support, sales
                      workflows, and automation.
                    </p>
                    <div className="bg-comic-white border-2 border-ink-black px-3.5 py-2 comic-shadow-ink -rotate-1 self-start">
                      <span className="font-label text-label-sm text-ink-black block">
                        &quot;Ops, Research &amp; Sales agents triaging leads and syncing your CRM
                        automatically.&quot;
                      </span>
                    </div>
                  </div>
                  <div className="sm:col-span-5 relative z-10 flex flex-col items-end gap-3">
                    <div className="w-full h-52 border-4 border-ink-black comic-shadow-ink overflow-hidden rotate-1 bg-near-black-violet">
                      <ComicImage
                        src={IMAGES.serviceNexus}
                        alt="NEXUS multi-agent AI systems manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="01 — NEXUS"
                      />
                    </div>
                    <span className="bg-[var(--neon-primary)] text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink">
                      INSPECT NEXUS ↗
                    </span>
                  </div>
                </div>
              </div>
            </ComicReveal>

            {/* 02 NODE */}
            <ComicReveal reveal="slash-right" className="lg:col-span-5">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('node')}
                onKeyDown={(e) => handleKeyDown(e, 'node')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-tr h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-[var(--neon-secondary)] lg:comic-poly-tr h-full relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-4 min-h-[420px]">
                  <div className="halftone-dark absolute inset-0 opacity-20 pointer-events-none" />
                  <div className="relative z-10 flex flex-col gap-3 lg:pl-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-[var(--neon-primary)] text-ink-black px-2.5 py-1 border-2 border-ink-black">
                        02 — NODE
                      </span>
                      <span className="font-label text-label-sm uppercase bg-comic-white text-ink-black px-2 py-1 border-2 border-ink-black">
                        AI-POWERED KIOSKS
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-ink-black">
                      INTELLIGENT IN-STORE KIOSKS.
                    </h3>
                    <p className="font-body text-body-md text-ink-black border-l-4 border-ink-black pl-3.5">
                      Interactive physical kiosks with embedded AI, voice interfaces, customer
                      assistance, and product discovery.
                    </p>
                    <div className="bg-[var(--neon-primary)] border-2 border-ink-black px-3.5 py-2 comic-shadow-ink rotate-1 self-start">
                      <span className="font-label text-label-sm text-ink-black block">
                        &quot;Ask the store kiosk by voice—get instant stock &amp; sizing
                        guidance.&quot;
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-end justify-between gap-4 mt-auto lg:pl-8">
                    <div className="w-44 h-36 border-4 border-ink-black comic-shadow-ink overflow-hidden -rotate-2 bg-near-black-violet">
                      <ComicImage
                        src={IMAGES.serviceNode}
                        alt="NODE AI-powered retail kiosk manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="02 — NODE"
                      />
                    </div>
                    <span className="bg-comic-white text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink whitespace-nowrap">
                      INSPECT NODE ↗
                    </span>
                  </div>
                </div>
              </div>
            </ComicReveal>
          </div>

          {/* ROW 2: 03 RE:FORM + 04 FORME */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* 03 RE:FORM */}
            <ComicReveal reveal="drop-slam" className="lg:col-span-5">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('reform')}
                onKeyDown={(e) => handleKeyDown(e, 'reform')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-ml h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-electric-violet text-comic-white lg:comic-poly-ml h-full relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-4 min-h-[400px]">
                  <div className="halftone-light absolute inset-0 opacity-40 pointer-events-none" />
                  <div className="relative z-10 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-[var(--neon-primary)] text-ink-black px-2.5 py-1 border-2 border-ink-black">
                        03 — RE:FORM
                      </span>
                      <span className="font-label text-label-sm uppercase text-comic-white">
                        BRAND REINVENTION
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-comic-white">
                      MODERNISE YOUR IDENTITY.
                    </h3>
                    <p className="font-body text-body-md text-comic-white border-l-4 border-[var(--neon-primary)] pl-3.5">
                      Branding, visual design, logo systems, positioning, and contemporary
                      communication for established businesses.
                    </p>
                    <div className="bg-near-black-violet border-2 border-[var(--neon-primary)] px-3.5 py-2 -rotate-1 self-start">
                      <span className="font-label text-label-sm text-[var(--neon-primary)] block">
                        &quot;Turn a dated 2010s logo into a sharp, unmistakable brand system.&quot;
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-end justify-between gap-4 mt-auto">
                    <div className="w-44 h-36 border-4 border-ink-black comic-shadow-primary overflow-hidden rotate-1 bg-near-black-violet">
                      <ComicImage
                        src={IMAGES.serviceReform}
                        alt="RE:FORM brand reinvention manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="03 — RE:FORM"
                      />
                    </div>
                    <span className="bg-[var(--neon-primary)] text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink whitespace-nowrap">
                      INSPECT RE:FORM ↗
                    </span>
                  </div>
                </div>
              </div>
            </ComicReveal>

            {/* 04 FORME */}
            <ComicReveal reveal="zoom-burst" className="lg:col-span-7">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('forme')}
                onKeyDown={(e) => handleKeyDown(e, 'forme')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-mr h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-[var(--neon-primary)] lg:comic-poly-mr h-full relative overflow-hidden p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center min-h-[400px]">
                  <div className="halftone-dark absolute inset-0 opacity-25 pointer-events-none" />
                  <div className="sm:col-span-5 relative z-10 lg:pl-6 order-2 sm:order-1">
                    <div className="border-4 border-ink-black comic-shadow-ink overflow-hidden -rotate-2 h-56 bg-near-black-violet">
                      <ComicImage
                        src={IMAGES.serviceForme}
                        alt="FORME sustainable packaging manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="04 — FORME"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-7 relative z-10 flex flex-col justify-between gap-3 order-1 sm:order-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-comic-white text-ink-black px-2.5 py-1 border-2 border-ink-black">
                        04 — FORME
                      </span>
                      <span className="font-label text-label-sm uppercase bg-ink-black text-comic-white px-2.5 py-1">
                        SUSTAINABLE PACKAGING
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-ink-black">
                      ECO-CONSCIOUS PACKAGING THAT SELLS.
                    </h3>
                    <p className="font-body text-body-md text-ink-black border-l-4 border-ink-black pl-3.5">
                      Aesthetic, environmentally conscious product packaging, labels, material
                      selection, and production coordination.
                    </p>
                    <div className="bg-comic-white border-2 border-ink-black px-3.5 py-2 comic-shadow-ink rotate-1 self-start">
                      <span className="font-label text-label-sm text-ink-black block">
                        &quot;FSC-certified boxes, soy-ink labels &amp; vendor-ready dielines.&quot;
                      </span>
                    </div>
                    <span className="self-start bg-[var(--neon-tertiary)] text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink">
                      INSPECT FORME ↗
                    </span>
                  </div>
                </div>
              </div>
            </ComicReveal>
          </div>

          {/* ROW 3: 05 FRAME + 06 DIALOGUE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* 05 FRAME */}
            <ComicReveal reveal="flip-up" className="lg:col-span-7">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('frame')}
                onKeyDown={(e) => handleKeyDown(e, 'frame')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-bl h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-near-black-violet text-comic-white lg:comic-poly-bl h-full relative overflow-hidden p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center min-h-[380px]">
                  <div className="halftone-neon absolute inset-0 opacity-65 pointer-events-none" />
                  <div className="sm:col-span-7 relative z-10 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-[var(--neon-tertiary)] text-ink-black px-2.5 py-1 border-2 border-ink-black">
                        05 — FRAME
                      </span>
                      <span className="font-label text-label-sm uppercase text-[var(--neon-tertiary)]">
                        WEBSITE DEVELOPMENT
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-comic-white">
                      FAST WEBSITES &amp; WEB APPS.
                    </h3>
                    <p className="font-body text-body-md text-comic-white border-l-4 border-[var(--neon-tertiary)] pl-3.5">
                      Professional business websites, e-commerce stores, landing pages, portfolios,
                      and custom web applications.
                    </p>
                    <div className="bg-deep-purple border-2 border-[var(--neon-tertiary)] px-3.5 py-2 -rotate-1 self-start">
                      <span className="font-label text-label-sm text-[var(--neon-tertiary)] block">
                        &quot;Conversion-ready storefronts &amp; custom portals built to scale.&quot;
                      </span>
                    </div>
                    <span className="self-start bg-[var(--neon-primary)] text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink">
                      INSPECT FRAME ↗
                    </span>
                  </div>
                  <div className="sm:col-span-5 relative z-10">
                    <div className="border-4 border-[var(--neon-tertiary)] overflow-hidden rotate-1 h-56 bg-deep-purple">
                      <ComicImage
                        src={IMAGES.serviceFrame}
                        alt="FRAME website development manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="05 — FRAME"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </ComicReveal>

            {/* 06 DIALOGUE */}
            <ComicReveal reveal="slash-right" className="lg:col-span-5">
              <div
                role="button"
                tabIndex={0}
                onClick={() => onSelectDetail('dialogue')}
                onKeyDown={(e) => handleKeyDown(e, 'dialogue')}
                className="discipline-shell bg-ink-black p-[4px] lg:comic-poly-br h-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--neon-primary)]"
              >
                <div className="bg-comic-white text-ink-black lg:comic-poly-br h-full relative overflow-hidden p-6 sm:p-8 flex flex-col justify-between gap-4 min-h-[380px]">
                  <div className="halftone-dark absolute inset-0 opacity-15 pointer-events-none" />
                  <div className="relative z-10 flex flex-col gap-3 lg:pl-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-label text-label-sm uppercase bg-[var(--neon-secondary)] text-ink-black px-2.5 py-1 border-2 border-ink-black">
                        06 — DIALOGUE
                      </span>
                      <span className="font-label text-label-sm uppercase text-electric-violet">
                        AI CHATBOTS
                      </span>
                    </div>
                    <h3 className="font-display text-headline-lg-mobile sm:text-headline-md uppercase text-ink-black">
                      24/7 CONVERSATIONAL ASSISTANTS.
                    </h3>
                    <p className="font-body text-body-md text-ink-black border-l-4 border-[var(--neon-secondary)] pl-3.5">
                      Customer-support chatbots, WhatsApp assistants, website bots, RAG knowledge
                      bots, and lead-generation systems.
                    </p>
                    <div className="bg-[var(--neon-primary)] border-2 border-ink-black px-3.5 py-2 comic-shadow-ink rotate-1 self-start">
                      <span className="font-label text-label-sm text-ink-black block">
                        &quot;Trained on your docs—answering WhatsApp &amp; web leads in
                        seconds.&quot;
                      </span>
                    </div>
                  </div>
                  <div className="relative z-10 flex items-end justify-between gap-4 mt-auto lg:pl-4">
                    <div className="w-44 h-36 border-4 border-ink-black comic-shadow-secondary overflow-hidden -rotate-1 bg-near-black-violet">
                      <ComicImage
                        src={IMAGES.serviceDialogue}
                        alt="DIALOGUE AI chatbots manga illustration"
                        className="panel-art w-full h-full object-cover transition-transform duration-300"
                        fallbackLabel="06 — DIALOGUE"
                      />
                    </div>
                    <span className="bg-[var(--neon-secondary)] text-ink-black font-label text-label-sm uppercase px-3 py-1.5 border-2 border-ink-black comic-shadow-ink whitespace-nowrap">
                      INSPECT DIALOGUE ↗
                    </span>
                  </div>
                </div>
              </div>
            </ComicReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
