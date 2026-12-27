import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, MessageCircle, Plus, Minus } from 'lucide-react';
import { TRAINING_PROGRAMS } from '@/data/siteData';
import { EDITORIAL_EASE, MaskHeading, Reveal } from '@/components/MotionPrimitives';

export function TrainingPrograms() {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = TRAINING_PROGRAMS[activeIndex];

  return (
    <section
      id="training"
      className="relative w-full scroll-mt-[96px] bg-[#171717] py-16 md:py-24 border-t border-white/10 overflow-hidden"
    >
      <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 md:mb-16">
          <div>
            <Reveal y={16}>
              <div className="flex items-center gap-4 mb-5">
                <span className="h-[2px] w-10 bg-[#E32636]" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.26em] text-[#E32636]">
                  Training Programs
                </span>
              </div>
            </Reveal>
            <MaskHeading
              as="h2"
              className="font-display text-[clamp(2.9rem,4.8vw,4.25rem)] font-extrabold uppercase leading-[0.92] text-white"
              lines={[
                'Built For Every',
                <>
                  Training <span className="text-[#E32636]">Discipline.</span>
                </>,
              ]}
            />
          </div>
          <Reveal delay={0.08} className="max-w-lg">
            <p className="text-[17px] sm:text-lg lg:text-[19px] text-[#B8B8B8] leading-[1.65]">
              Select any discipline to explore its training environment, focus areas, and direct
              club enquiry options.
            </p>
          </Reveal>
        </div>

        {/* Equal-Height Split: Left Image EXACTLY Matches Right Accordion Column */}
        <div className="grid lg:grid-cols-12 gap-8 xl:gap-12 items-stretch">
          {/* Left Full-Height Visual Panel */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="relative flex-1 min-h-[340px] sm:min-h-[420px] lg:min-h-0 overflow-hidden bg-[#0B0B0C] border border-white/15 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={active.id}
                  src={active.image}
                  alt={active.imageAlt}
                  initial={{ opacity: 0.25, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0.25 }}
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                  className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
                />
              </AnimatePresence>

              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C] via-[#0B0B0C]/35 to-[#0B0B0C]/20 pointer-events-none" />

              {/* Top Tag */}
              <div className="absolute top-6 left-6 right-6 flex flex-wrap items-center justify-between gap-3 z-10">
                <span className="bg-[#E32636] px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.2em] text-white">
                  Program {active.index}
                </span>
                <span className="bg-[#0B0B0C]/85 border border-white/20 px-4 py-1.5 text-[12px] font-medium uppercase tracking-[0.18em] text-white/95">
                  {active.zoneLabel}
                </span>
              </div>

              {/* Bottom Caption */}
              <div className="absolute bottom-7 left-7 right-7 z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
                <div>
                  <div className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#E32636]">
                    {active.subtitle}
                  </div>
                  <h3 className="mt-1.5 font-display text-4xl sm:text-[2.8rem] font-bold uppercase text-white leading-none">
                    {active.title}
                  </h3>
                </div>

                <a
                  href="#contact"
                  className="self-start sm:self-auto inline-flex items-center justify-center gap-2.5 bg-white hover:bg-[#E32636] text-[#0B0B0C] hover:text-white px-6 py-3.5 text-[12px] font-bold uppercase tracking-[0.2em] transition-colors shrink-0 rounded-[3px]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enquire
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Focus Pills anchored cleanly at bottom matching right column bottom edge */}
            <div className="flex flex-wrap gap-3 shrink-0">
              {active.focusAreas.map((focus) => (
                <span
                  key={focus}
                  className="border border-white/18 bg-[#0B0B0C] px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-white/90"
                >
                  {focus}
                </span>
              ))}
            </div>
          </div>

          {/* Right Interactive Expanding Accordion */}
          <div className="lg:col-span-6 flex flex-col border-t border-white/15 divide-y divide-white/12">
            {TRAINING_PROGRAMS.map((program, idx) => {
              const isOpen = idx === activeIndex;
              return (
                <div
                  key={program.id}
                  className={`transition-colors duration-200 ${
                    isOpen ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-expanded={isOpen}
                    className="w-full py-6 sm:py-7 px-4 sm:px-6 flex items-center justify-between gap-5 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-5 sm:gap-6 min-w-0">
                      <span
                        className={`font-display text-3xl font-bold leading-none transition-colors shrink-0 ${
                          isOpen ? 'text-[#E32636]' : 'text-white/35'
                        }`}
                      >
                        {program.index}
                      </span>
                      <div className="min-w-0">
                        <span
                          className={`block font-display text-[1.9rem] sm:text-[2.25rem] font-bold uppercase tracking-[0.02em] leading-none transition-colors ${
                            isOpen ? 'text-white' : 'text-white/80'
                          }`}
                        >
                          {program.title}
                        </span>
                        <span className="mt-2 block text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.18em] text-[#A0A0A0]">
                          {program.subtitle}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`h-11 w-11 border flex items-center justify-center shrink-0 transition-colors rounded-[2px] ${
                        isOpen
                          ? 'border-[#E32636] bg-[#E32636] text-white'
                          : 'border-white/20 text-white/70'
                      }`}
                    >
                      {isOpen ? <Minus className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-6 pb-7 pl-14 sm:pl-[4.75rem] space-y-5">
                      <p className="text-[17px] text-[#D4D4D4] leading-[1.68] max-w-xl">
                        {program.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-5 text-[12px] uppercase tracking-[0.18em]">
                        <a
                          href="#contact"
                          className="inline-flex items-center gap-1.5 text-[#E32636] hover:text-white transition-colors font-bold"
                        >
                          North Club
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                        <span className="text-white/25">|</span>
                        <a
                          href="#contact"
                          className="inline-flex items-center gap-1.5 text-white/85 hover:text-[#E32636] transition-colors font-bold"
                        >
                          East Club
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
