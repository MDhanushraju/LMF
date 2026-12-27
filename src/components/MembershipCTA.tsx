import { ArrowRight, MessageCircle } from 'lucide-react';
import { CTA_BG_IMAGE } from '@/data/siteData';
import { BRANCHES } from '@/data/branches';
import { MaskHeading, Reveal } from '@/components/MotionPrimitives';

export function MembershipCTA() {
  const scrollToContact = () => {
    const el = document.getElementById('contact');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      id="join"
      className="relative w-full scroll-mt-[96px] py-24 md:py-32 bg-[#171717] overflow-hidden border-t border-white/10"
    >
      <div className="absolute inset-0">
        <img
          src={CTA_BG_IMAGE}
          alt="Heavy matte black dumbbells inside dark strength sanctuary"
          loading="lazy"
          className="h-full w-full object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0C]/95 via-[#0B0B0C]/65 to-[#0B0B0C]/95" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20 text-center">
        <Reveal y={14} className="inline-flex items-center gap-4 mb-8">
          <span className="h-[1px] w-9 bg-[#E32636]" />
          <span className="text-[13px] font-semibold uppercase tracking-[0.3em] text-[#E32636]">
            Join The Club
          </span>
          <span className="h-[1px] w-9 bg-[#E32636]" />
        </Reveal>

        <MaskHeading
          as="h2"
          className="font-display text-[clamp(3.4rem,8vw,6.8rem)] font-extrabold uppercase leading-[0.88] text-white tracking-[-0.015em]"
          lines={[
            'Your Next Chapter',
            <>
              Starts <span className="text-[#E32636]">Here.</span>
            </>,
          ]}
        />

        <Reveal delay={0.1}>
          <p className="mt-8 mx-auto max-w-2xl text-lg sm:text-xl text-[#D8D8D8] leading-[1.65]">
            Step into LMF. Train with purpose. Build your strongest self.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-4">
            <button
              type="button"
              onClick={scrollToContact}
              className="inline-flex items-center justify-center gap-3 bg-[#E32636] hover:bg-[#cf1e2d] hover:-translate-y-0.5 text-white px-9 py-4.5 text-[13px] font-bold uppercase tracking-[0.2em] rounded-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-all duration-200 group cursor-pointer"
            >
              Enquire Now
              <ArrowRight className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-1" />
            </button>

            {BRANCHES.map((branch) => (
              <a
                key={branch.id}
                href="#contact"
                className="inline-flex items-center justify-center gap-2.5 bg-[#0B0B0C]/75 hover:bg-white hover:text-[#0B0B0C] hover:-translate-y-0.5 text-white border border-white/30 hover:border-white px-8 py-4.5 text-[13px] font-bold uppercase tracking-[0.2em] transition-all duration-200 rounded-[3px]"
              >
                <MessageCircle className="h-4.5 w-4.5 text-[#E32636]" />
                {branch.name}
              </a>
            ))}
          </div>

          <p className="mt-7 text-[13px] uppercase tracking-[0.2em] text-[#A0A0A0]">
            Enquire directly for current membership options and club tours.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
