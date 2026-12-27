import { useState, useCallback, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Star, MapPin } from 'lucide-react';
import { TESTIMONIALS } from '@/data/testimonials';
import { EDITORIAL_EASE, Reveal } from '@/components/MotionPrimitives';

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  const next = useCallback(() => {
    setDirection(1);
    setIndex((prev) => (prev + 1) % TESTIMONIALS.length);
  }, []);

  const prev = useCallback(() => {
    setDirection(-1);
    setIndex((prev) => (prev - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  }, []);

  useEffect(() => {
    const id = window.setInterval(next, 7000);
    return () => window.clearInterval(id);
  }, [next, index]);

  const current = TESTIMONIALS[index];

  return (
    <section
      id="reviews"
      className="relative w-full scroll-mt-[96px] bg-[#0B0B0C] py-16 md:py-24 border-t border-white/10 overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute top-8 left-1/2 -translate-x-1/2 font-display text-[26rem] leading-none text-[#E32636]/[0.06]"
      >
        &ldquo;
      </div>

      <div className="relative mx-auto w-full max-w-[1380px] px-5 sm:px-8 lg:px-14 text-center">
        <Reveal y={16} className="inline-flex flex-wrap items-center justify-center gap-3.5 mb-8">
          <span className="hidden sm:inline-block h-[1px] w-9 bg-[#E32636]" />
          <span className="text-[13px] font-semibold uppercase tracking-[0.24em] sm:tracking-[0.28em] text-[#E32636]">
            Demo Testimonials · Sample Layout Content
          </span>
          <span className="hidden sm:inline-block h-[1px] w-9 bg-[#E32636]" />
        </Reveal>

        <div
          style={{ perspective: '1000px' }}
          className="min-h-[290px] sm:min-h-[270px] flex flex-col justify-center items-center my-6"
        >
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 34 : -34, rotateY: direction > 0 ? 8 : -8 }}
              animate={{ opacity: 1, x: 0, rotateY: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -34 : 34, rotateY: direction > 0 ? -8 : 8 }}
              transition={{ duration: 0.34, ease: EDITORIAL_EASE }}
              className="space-y-9 will-change-transform"
            >
              <div className="flex items-center justify-center gap-1.5">
                {[...Array(current.rating)].map((_, i) => (
                  <Star key={i} className="h-5 w-5 fill-[#E32636] text-[#E32636]" />
                ))}
              </div>

              <blockquote className="font-display text-[clamp(2.1rem,4.4vw,3.9rem)] font-bold uppercase leading-[1.08] tracking-[0.005em] text-white max-w-5xl mx-auto">
                &ldquo;{current.text}&rdquo;
              </blockquote>

              <div className="flex flex-wrap items-center justify-center gap-4 text-[13px] sm:text-[14px] uppercase tracking-[0.2em] text-[#B0B0B0]">
                <span className="text-white font-semibold">{current.label}</span>
                <span className="text-[#E32636]">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#E32636]" />
                  {current.branch}
                </span>
                <span className="text-white/25">|</span>
                <span>{current.time}</span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Larger Clean Controls */}
        <div className="mt-14 pt-8 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {TESTIMONIALS.map((item, i) => {
              const active = i === index;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setDirection(i >= index ? 1 : -1);
                    setIndex(i);
                  }}
                  aria-label={`View feedback ${item.index}`}
                  className="group flex items-center gap-2.5 cursor-pointer py-2"
                >
                  <span
                    className={`h-[3px] transition-all duration-500 ${
                      active ? 'w-14 bg-[#E32636]' : 'w-7 bg-white/25 group-hover:bg-white/60'
                    }`}
                  />
                  <span
                    className={`text-[12px] font-bold tracking-[0.18em] ${
                      active ? 'text-white' : 'text-white/40'
                    }`}
                  >
                    {item.index}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={prev}
              aria-label="Previous feedback"
              className="h-14 w-14 border border-white/25 hover:border-[#E32636] hover:bg-[#E32636] text-white flex items-center justify-center transition-colors cursor-pointer rounded-[3px]"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next feedback"
              className="h-14 w-14 border border-white/25 hover:border-[#E32636] hover:bg-[#E32636] text-white flex items-center justify-center transition-colors cursor-pointer rounded-[3px]"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
