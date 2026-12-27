import { BRAND_STORY_IMAGE, BRAND_STORY_SECONDARY_IMAGE } from '@/data/siteData';
import { DepthReveal, MaskHeading, Reveal } from '@/components/MotionPrimitives';
import { Tilt3D } from '@/components/Tilt3D';

export function BrandStory() {
  return (
    <section
      id="story"
      className="relative w-full scroll-mt-[96px] bg-[#0B0B0C] py-16 md:py-24 overflow-hidden border-t border-white/10"
    >
      <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        {/* Compact balanced marquee strip that never pushes the headline off-screen */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden border-y border-white/10 py-3 mb-12 md:mb-14"
        >
          <div className="animate-marquee-slow font-display text-[clamp(2rem,4vw,3rem)] font-bold uppercase leading-none tracking-[0.14em] text-white/25">
            <span className="pr-14">
              LEON MAESTRO DE FITNESS <span className="text-[#E32636] mx-4">·</span> BUILT FOR STRENGTH <span className="text-[#E32636] mx-4">·</span>
            </span>
            <span className="pr-14">
              LEON MAESTRO DE FITNESS <span className="text-[#E32636] mx-4">·</span> BUILT FOR STRENGTH <span className="text-[#E32636] mx-4">·</span>
            </span>
            <span className="pr-14">
              LEON MAESTRO DE FITNESS <span className="text-[#E32636] mx-4">·</span> BUILT FOR STRENGTH <span className="text-[#E32636] mx-4">·</span>
            </span>
          </div>
        </div>

        {/* Clean balanced spread sized to fit completely in one desktop viewport */}
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Headline Column */}
          <div className="lg:col-span-6 space-y-6">
            <Reveal y={14}>
              <div className="flex items-center gap-4">
                <span className="h-[2px] w-10 bg-[#E32636]" />
                <span className="text-[13px] font-semibold uppercase tracking-[0.26em] text-[#E32636]">
                  About LMF · Our Standard
                </span>
              </div>
            </Reveal>

            <MaskHeading
              as="h2"
              className="font-display text-[clamp(3rem,5vw,4.25rem)] font-extrabold uppercase leading-[0.9] tracking-[-0.015em] text-white"
              lines={[
                'Not Just A Gym.',
                <>
                  A <span className="text-[#E32636]">Discipline</span>
                </>,
                'You Live By.',
              ]}
            />
          </div>

          {/* Right Architectural Visual */}
          <div className="lg:col-span-6 relative pb-6 sm:pb-8">
            <DepthReveal>
              <Tilt3D maxTilt={4} className="w-full">
                <div className="relative overflow-hidden bg-[#171717] aspect-[5/4] w-full border border-white/12 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
                  <img
                    src={BRAND_STORY_IMAGE}
                    alt="Dark concrete conditioning lane with kettlebells and battle ropes"
                    loading="lazy"
                    className="h-full w-full object-cover object-center transition-transform duration-500 hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#0B0B0C]/85 via-transparent to-[#0B0B0C]/35" />

                  <div className="absolute top-6 left-6 right-6 flex items-start justify-between gap-4">
                    <div>
                      <span className="block text-[12px] font-bold uppercase tracking-[0.24em] text-[#E32636]">
                        Conditioning Architecture
                      </span>
                      <span className="font-display text-2xl sm:text-[1.95rem] uppercase tracking-[0.03em] text-white leading-tight">
                        Turf Lane &amp; Functional Suite
                      </span>
                    </div>
                    <span className="bg-[#0B0B0C]/80 border border-white/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/85 shrink-0">
                      EST. 2012
                    </span>
                  </div>
                </div>
              </Tilt3D>
            </DepthReveal>

            <div className="hidden sm:block absolute bottom-0 -left-8 w-[48%] max-w-[300px] z-20">
              <div className="bg-[#0B0B0C] p-2.5 border border-white/20 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]">
                <div className="relative aspect-[16/10] overflow-hidden bg-[#171717]">
                  <img
                    src={BRAND_STORY_SECONDARY_IMAGE}
                    alt="Precision matte black dumbbells on commercial rack"
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-2 px-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">
                  <span>Free-Weight Standard</span>
                  <span className="text-[#E32636]">02</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
