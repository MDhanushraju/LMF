import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, X, Check, Info } from 'lucide-react';
import { DEMO_TRAINERS } from '@/data/trainers';
import { DepthReveal, EDITORIAL_EASE, MaskHeading, Reveal } from '@/components/MotionPrimitives';
import { Tilt3D } from '@/components/Tilt3D';
import type { Trainer } from '@/types';

export function Trainers() {
  const [selected, setSelected] = useState<Trainer | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [selected]);

  return (
    <section
      id="coaches"
      className="relative w-full scroll-mt-[96px] bg-[#0B0B0C] py-16 md:py-24 border-t border-white/10 overflow-hidden"
    >
      <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 md:mb-18">
          <div>
            <Reveal y={16}>
              <div className="flex items-center gap-4 mb-5">
                <span className="h-[2px] w-10 bg-[#E32636]" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.26em] text-[#E32636]">
                  Coaching Profiles
                </span>
              </div>
            </Reveal>
            <MaskHeading
              as="h2"
              className="font-display text-[clamp(2.9rem,4.8vw,4.25rem)] font-extrabold uppercase leading-[0.92] text-white"
              lines={[
                'Dedicated Focus.',
                <>
                  Elite <span className="text-[#E32636]">Guidance.</span>
                </>,
              ]}
            />
          </div>

          <Reveal delay={0.12} className="max-w-md">
            <div className="inline-flex items-start gap-3 border border-white/15 bg-[#171717] px-5 py-4 text-[14px] sm:text-[15px] text-[#B8B8B8] leading-relaxed">
              <Info className="h-5 w-5 text-[#E32636] shrink-0 mt-0.5" />
              <span>
                Three demonstration profiles shown for layout preview only (not actual LMF
                employees).
              </span>
            </div>
          </Reveal>
        </div>

        {/* Three Monumental 3D Interactive Portrait Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-9 items-stretch">
          {DEMO_TRAINERS.map((trainer, idx) => (
            <DepthReveal key={trainer.id} delay={idx * 0.1} tiltFrom={8} className="h-full">
              <Tilt3D maxTilt={6} className="h-full">
                <article
                  onClick={() => setSelected(trainer)}
                  className="group flex flex-col bg-[#171717] border border-white/12 hover:border-[#E32636] transition-colors duration-500 overflow-hidden cursor-pointer h-full shadow-[0_28px_60px_-24px_rgba(0,0,0,0.88)]"
                >
                  {/* 3:4 Portrait Frame with Z-Depth Overlay Elements */}
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#0E0E10]">
                    <img
                      src={trainer.image}
                      alt={`${trainer.name} — ${trainer.role} (Demonstration Profile)`}
                      loading="lazy"
                      className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-transparent to-transparent" />

                    <div
                      style={{ transform: 'translateZ(26px)' }}
                      className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2"
                    >
                      <span className="font-display text-3xl font-bold text-white/95 leading-none">
                        {trainer.index}
                      </span>
                      <span className="bg-[#0B0B0C]/85 border border-white/20 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white/90">
                        Demo Profile
                      </span>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E32636] scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500" />
                  </div>

                  {/* Enlarged Balanced Content Block */}
                  <div
                    style={{ transform: 'translateZ(20px)' }}
                    className="p-6 md:p-5 lg:p-8 flex flex-col flex-1 justify-between gap-6"
                  >
                    <div>
                      <div className="text-[12px] font-bold uppercase tracking-[0.22em] text-[#E32636]">
                        {trainer.role}
                      </div>
                      <h3 className="mt-2 font-display text-[2.2rem] md:text-[1.85rem] lg:text-[2.6rem] font-bold uppercase leading-[1.0] text-white">
                        {trainer.name}
                      </h3>
                      <div className="mt-3 text-[13px] lg:text-[14px] uppercase tracking-[0.14em] text-white/85 font-semibold">
                        {trainer.specialization}
                      </div>
                      <p className="mt-3 text-[15px] lg:text-[17px] text-[#B0B0B0] leading-[1.6]">
                        {trainer.tagline}
                      </p>
                    </div>

                    <div className="pt-5 border-t border-white/12 flex items-center justify-between mt-auto">
                      <span className="text-[12px] font-semibold uppercase tracking-[0.2em] text-white/65">
                        View Overview
                      </span>
                      <span className="h-11 w-11 border border-white/20 group-hover:border-[#E32636] group-hover:bg-[#E32636] flex items-center justify-center text-white transition-colors rounded-[2px]">
                        <ArrowUpRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </article>
              </Tilt3D>
            </DepthReveal>
          ))}
        </div>
      </div>

      {/* Profile Overview Modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelected(null)}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-coach-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#171717] border border-white/15 grid md:grid-cols-12 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close profile overview"
                className="absolute top-4 right-4 z-20 h-11 w-11 bg-[#0B0B0C]/85 border border-white/20 flex items-center justify-center text-white hover:border-[#E32636] hover:text-[#E32636] transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="md:col-span-5 relative aspect-[3/4] md:aspect-auto bg-[#0B0B0C]">
                <img
                  src={selected.image}
                  alt={selected.name}
                  className="h-full w-full object-cover object-top"
                />
              </div>

              <div className="md:col-span-7 p-8 sm:p-11 flex flex-col justify-between gap-7">
                <div className="space-y-5">
                  <span className="inline-block bg-[#E32636] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-white">
                    Demonstration Profile
                  </span>
                  <div>
                    <h3
                      id="demo-coach-modal-title"
                      className="font-display text-5xl font-bold uppercase text-white leading-none"
                    >
                      {selected.name}
                    </h3>
                    <p className="mt-2.5 text-[14px] font-semibold uppercase tracking-[0.2em] text-[#E32636]">
                      {selected.role} · {selected.specialization}
                    </p>
                  </div>
                  <p className="text-[17px] text-[#D8D8D8] leading-[1.7]">{selected.bio}</p>
                  <ul className="space-y-3 pt-2">
                    {selected.focusPillars.map((pillar) => (
                      <li key={pillar} className="flex items-center gap-3 text-[16px] text-white/95">
                        <Check className="h-5 w-5 text-[#E32636] shrink-0" />
                        <span>{pillar}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-[13px] uppercase tracking-[0.16em] text-[#A0A0A0] pt-5 border-t border-white/12">
                  Contact LMF directly to connect with an active club coach.
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
