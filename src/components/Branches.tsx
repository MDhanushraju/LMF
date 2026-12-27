import { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Clock, Phone, Star, ExternalLink, MessageCircle, Check } from 'lucide-react';
import { BRANCHES, BRAND_CONTACT } from '@/data/branches';
import { DepthReveal, EDITORIAL_EASE, MaskHeading, Reveal } from '@/components/MotionPrimitives';
import type { Branch } from '@/types';

function SplitBranchPanel({ branch, reverse }: { branch: Branch; reverse: boolean }) {
  const [activePhoto, setActivePhoto] = useState(0);
  const currentImg =
    activePhoto === 0 ? branch.heroImage : branch.photos[activePhoto - 1]?.src ?? branch.heroImage;
  const thumbs = [{ src: branch.heroImage, zone: 'Main Floor' }, ...branch.photos.slice(0, 3)];

  return (
    <DepthReveal>
      <article className="grid lg:grid-cols-12 border border-white/15 bg-[#171717] overflow-hidden shadow-[0_24px_60px_-26px_rgba(0,0,0,0.88)] hover:border-white/25 transition-colors">
          {/* Split Media Half */}
          <div
            className={`lg:col-span-6 flex flex-col bg-[#0B0B0C] ${
              reverse ? 'lg:order-2 lg:border-l lg:border-white/12' : 'lg:border-r lg:border-white/12'
            }`}
          >
            <div className="relative flex-1 min-h-[320px] sm:min-h-[440px] overflow-hidden">
              <motion.img
                key={currentImg}
                src={currentImg}
                alt={`LMF ${branch.name} concept`}
                initial={{ opacity: 0.4, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0C]/80 via-transparent to-transparent" />

              <div className="absolute top-6 left-6 right-6 flex items-center justify-between gap-2">
                <span className="bg-[#E32636] px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.2em] text-white">
                  Club {branch.index}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-[#0B0B0C]/85 border border-white/20 px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-white">
                  <Star className="h-3.5 w-3.5 fill-[#E32636] text-[#E32636]" />
                  {branch.rating} Data
                </span>
              </div>
            </div>

            <div className="grid grid-cols-4 border-t border-white/12 divide-x divide-white/12">
              {thumbs.map((thumb, idx) => (
                <button
                  key={`${branch.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActivePhoto(idx)}
                  className={`relative aspect-[16/10] overflow-hidden cursor-pointer ${
                    activePhoto === idx
                      ? 'ring-2 ring-inset ring-[#E32636]'
                      : 'opacity-65 hover:opacity-100'
                  } transition-opacity`}
                  aria-label={`View ${branch.name} ${thumb.zone}`}
                >
                  <img src={thumb.src} alt={thumb.zone} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Split Editorial Details Half — Enlarged Legibility */}
          <div
            className={`lg:col-span-6 p-8 sm:p-11 lg:p-14 flex flex-col justify-between gap-9 ${
              reverse ? 'lg:order-1' : ''
            }`}
          >
            <div className="space-y-7">
              <div>
                <div className="flex items-center gap-3.5 mb-3">
                  <span className="text-[12px] font-bold uppercase tracking-[0.26em] text-[#E32636]">
                    {branch.badge ?? 'LMF Club'}
                  </span>
                  <span className="h-[1px] w-10 bg-[#E32636]/75" />
                </div>
                <h3 className="font-display text-[clamp(2.8rem,4.6vw,4.3rem)] font-extrabold uppercase leading-[0.92] text-white">
                  {branch.name}
                </h3>
              </div>

              <p className="text-[17px] sm:text-[18px] text-[#C4C4C4] leading-[1.68]">
                {branch.description}
              </p>

              <div className="space-y-5 py-6 border-y border-white/12">
                <div className="flex items-start gap-4">
                  <MapPin className="h-5 w-5 text-[#E32636] shrink-0 mt-1" />
                  <div>
                    <div className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
                      Address
                    </div>
                    <p className="mt-1 text-[16px] sm:text-[17px] text-white leading-relaxed">
                      {branch.address}
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-5 pt-1">
                  <div className="flex items-start gap-4">
                    <Clock className="h-5 w-5 text-[#E32636] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
                        Hours
                      </div>
                      <div className="mt-1 text-[16px] text-white font-semibold">
                        {branch.hours}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <Phone className="h-5 w-5 text-[#E32636] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
                        Phone
                      </div>
                      <a
                        href={branch.phoneHref}
                        className="mt-1 block text-[16px] text-white font-semibold hover:text-[#E32636] transition-colors"
                      >
                        {branch.phone}
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <ul className="grid sm:grid-cols-2 gap-3.5">
                {branch.highlights.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-[15px] text-white/90">
                    <Check className="h-4.5 w-4.5 text-[#E32636] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <motion.a
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                href={branch.whatsappUrl}
                className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2.5 bg-[#E32636] hover:bg-[#cf1e2d] text-white px-6 py-4 text-[13px] font-bold uppercase tracking-[0.18em] transition-colors rounded-[3px]"
              >
                <MessageCircle className="h-4.5 w-4.5" />
                Enquire Now
              </motion.a>
              <motion.a
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                href={branch.mapsUrl}
                className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2.5 border border-white/30 hover:border-white hover:bg-white hover:text-[#0B0B0C] text-white px-6 py-4 text-[13px] font-bold uppercase tracking-[0.18em] transition-colors rounded-[3px]"
              >
                Club Details
                <ExternalLink className="h-4 w-4" />
              </motion.a>
            </div>
          </div>
        </article>
    </DepthReveal>
  );
}

export function Branches() {
  return (
    <section
      id="locations"
      className="relative w-full scroll-mt-[96px] bg-[#171717] py-16 md:py-24 border-t border-white/10 overflow-hidden"
    >
      <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14 md:mb-18">
          <div>
            <Reveal y={16}>
              <div className="flex items-center gap-4 mb-5">
                <span className="h-[2px] w-10 bg-[#E32636]" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.26em] text-[#E32636]">
                  Branch Locations
                </span>
              </div>
            </Reveal>
            <MaskHeading
              as="h2"
              className="font-display text-[clamp(2.9rem,4.8vw,4.25rem)] font-extrabold uppercase leading-[0.92] text-white"
              lines={[
                'Two Club Concepts.',
                <>
                  One <span className="text-[#E32636]">Standard.</span>
                </>,
              ]}
            />
          </div>
          <Reveal delay={0.12} className="max-w-lg">
            <p className="text-[17px] sm:text-lg lg:text-[19px] text-[#B8B8B8] leading-[1.65]">
              Demonstration layouts for North Club and East Club — showcasing consistent
              architecture, equipment zoning, and schedule ({BRAND_CONTACT.hours}).
            </p>
          </Reveal>
        </div>

        <div className="space-y-12 md:space-y-16">
          {BRANCHES.map((branch, idx) => (
            <SplitBranchPanel key={branch.id} branch={branch} reverse={idx % 2 === 1} />
          ))}
        </div>
      </div>
    </section>
  );
}
