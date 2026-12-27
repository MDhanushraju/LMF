import { motion } from 'framer-motion';
import { ArrowRight, MapPin, ArrowDown } from 'lucide-react';
import { HERO_MEDIA } from '@/data/siteData';
import { BRAND_CONTACT } from '@/data/branches';
import { EDITORIAL_EASE } from '@/components/MotionPrimitives';

export function Hero() {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="home"
      className="relative w-full min-h-[100svh] flex items-center justify-center overflow-hidden bg-[#0B0B0C]"
    >
      {/* True Edge-to-Edge Full-Viewport Background (GPU compositor-friendly) */}
      <div className="absolute inset-0 w-full h-full">
        <motion.img
          src={HERO_MEDIA}
          alt="Luxury dark architectural strength training club with power racks and crimson LED accents"
          initial={{ scale: 1.06 }}
          animate={{ scale: 1.0 }}
          transition={{ duration: 1.2, ease: EDITORIAL_EASE }}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0C]/78 via-[#0B0B0C]/35 to-[#0B0B0C]/95" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0C]/72 via-transparent to-[#0B0B0C]/72" />
      </div>

      {/* Crisp Architectural Frame (zero mouse-move repaint) */}
      <div
        aria-hidden="true"
        className="hidden xl:block pointer-events-none absolute inset-x-16 inset-y-24 border border-white/[0.06]"
      >
        <span className="absolute -top-[1px] -left-[1px] h-7 w-7 border-t-2 border-l-2 border-[#E32636]" />
        <span className="absolute -top-[1px] -right-[1px] h-7 w-7 border-t-2 border-r-2 border-[#E32636]" />
        <span className="absolute -bottom-[1px] -left-[1px] h-7 w-7 border-b-2 border-l-2 border-[#E32636]" />
        <span className="absolute -bottom-[1px] -right-[1px] h-7 w-7 border-b-2 border-r-2 border-[#E32636]" />
      </div>

      {/* Centered Full-Screen Content */}
      <div className="relative z-10 w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20 pt-24 pb-28 flex flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05, ease: EDITORIAL_EASE }}
          className="inline-flex flex-wrap items-center justify-center gap-3.5 mb-7"
        >
          <span className="hidden sm:inline-block h-[1px] w-9 bg-[#E32636]" />
          <span className="text-[12px] sm:text-[13px] font-semibold uppercase tracking-[0.24em] sm:tracking-[0.34em] text-white/90">
            LMF · Leon Maestro De Fitness · Est. {BRAND_CONTACT.established}
          </span>
          <span className="hidden sm:inline-block h-[1px] w-9 bg-[#E32636]" />
        </motion.div>

        <h1 className="font-display font-extrabold uppercase text-white tracking-[-0.015em] leading-[0.88] max-w-[1460px]">
          <span className="block overflow-hidden pb-1">
            <motion.span
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.1, ease: EDITORIAL_EASE }}
              className="block text-[clamp(3.4rem,8.2vw,6.875rem)]"
            >
              Train With
            </motion.span>
          </span>
          <span className="block overflow-hidden pb-1">
            <motion.span
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.18, ease: EDITORIAL_EASE }}
              className="block text-[clamp(3.4rem,8.2vw,6.875rem)] text-[#E32636]"
            >
              Zero Compromise.
            </motion.span>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.28, ease: EDITORIAL_EASE }}
          className="mt-7 sm:mt-8 max-w-3xl text-base sm:text-lg lg:text-[20px] text-[#D8D8D8] leading-[1.65]"
        >
          Built through discipline. Defined by strength. A modern dark-architecture strength
          club built for serious training and real progress.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.36, ease: EDITORIAL_EASE }}
          className="mt-10 w-full max-w-lg sm:max-w-none flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4"
        >
          <button
            type="button"
            onClick={() => scrollTo('training')}
            className="inline-flex items-center justify-center gap-3 bg-[#E32636] hover:bg-[#cf1e2d] hover:-translate-y-0.5 text-white px-9 py-4.5 text-[13px] font-bold uppercase tracking-[0.2em] rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 group cursor-pointer"
          >
            <span>Explore Training</span>
            <ArrowRight className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <button
            type="button"
            onClick={() => scrollTo('locations')}
            className="inline-flex items-center justify-center gap-3 bg-[#0B0B0C]/75 hover:bg-white hover:text-[#0B0B0C] hover:-translate-y-0.5 text-white border border-white/35 hover:border-white px-9 py-4.5 text-[13px] font-bold uppercase tracking-[0.2em] transition-all duration-200 rounded-[3px] cursor-pointer"
          >
            <span>Find Your Branch</span>
            <MapPin className="h-4.5 w-4.5" />
          </button>
        </motion.div>
      </div>

      {/* Bottom Rail (no backdrop blur cost) */}
      <div className="absolute bottom-0 left-0 right-0 z-10 border-t border-white/12 bg-[#0B0B0C]/85">
        <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20 py-4.5 flex items-center justify-between gap-4 text-[12px] sm:text-[13px] uppercase tracking-[0.18em] text-[#A0A0A0]">
          <div className="flex flex-wrap items-center gap-x-7 gap-y-1">
            <span>
              <strong className="text-white font-semibold">02</strong> Clubs
            </span>
            <span className="hidden sm:inline text-white/25">|</span>
            <span>
              <strong className="text-white font-semibold">Open</strong> {BRAND_CONTACT.hours}
            </span>
            <span className="hidden md:inline text-white/25">|</span>
            <span className="hidden md:inline">
              <strong className="text-white font-semibold">3D</strong> Depth Experience
            </span>
          </div>

          <button
            type="button"
            onClick={() => scrollTo('story')}
            className="inline-flex items-center gap-2.5 text-white/85 hover:text-[#E32636] transition-colors cursor-pointer shrink-0 font-medium"
            aria-label="Scroll to Our Story"
          >
            <span className="hidden sm:inline">Scroll</span>
            <ArrowDown className="h-4 w-4 text-[#E32636]" />
          </button>
        </div>
      </div>
    </section>
  );
}
