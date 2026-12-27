import { Link } from 'react-router-dom';
import { Instagram, Facebook, MessageCircle, ArrowUpRight } from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import { BRANCHES, BRAND_CONTACT } from '@/data/branches';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Our Story', href: '#story' },
  { label: 'Training', href: '#training' },
  { label: 'Coaches', href: '#coaches' },
  { label: 'Locations', href: '#locations' },
  { label: 'Reviews', href: '#reviews' },
  { label: 'Contact', href: '#contact' },
];

export function Footer() {
  const scrollTo = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const target = document.getElementById(href.replace('#', ''));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="relative w-full bg-[#0B0B0C] border-t border-white/10 pt-24 pb-10 overflow-hidden">
      <div className="mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-14 xl:px-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/12">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-6">
            <a
              href="#home"
              onClick={(e) => scrollTo(e, '#home')}
              className="inline-flex items-center gap-4"
            >
              <img src={lionMark} alt="LMF Lion Emblem" className="h-12 w-12 object-contain" />
              <div>
                <span className="block font-display text-4xl font-bold tracking-[0.14em] text-white leading-none">
                  L<span className="text-[#E32636]">M</span>F
                </span>
                <span className="block text-[11px] uppercase tracking-[0.26em] text-[#A0A0A0] mt-1">
                  Leon Maestro De Fitness
                </span>
              </div>
            </a>
            <p className="text-[16px] text-[#A0A0A0] leading-[1.7] max-w-md">
              Dark-architecture strength club concept redesign. Built with demonstration data and
              curated black-red-white visual direction.
            </p>
            <div className="flex items-center gap-3.5 pt-1">
              <a
                href={BRAND_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="h-12 w-12 border border-white/18 hover:border-[#E32636] hover:text-[#E32636] flex items-center justify-center text-white transition-colors rounded-[3px]"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href={BRAND_CONTACT.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="h-12 w-12 border border-white/18 hover:border-[#E32636] hover:text-[#E32636] flex items-center justify-center text-white transition-colors rounded-[3px]"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href={BRAND_CONTACT.whatsappGeneralUrl}
                aria-label="Contact"
                className="h-12 w-12 border border-white/18 hover:border-[#E32636] hover:text-[#E32636] flex items-center justify-center text-white transition-colors rounded-[3px]"
              >
                <MessageCircle className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.26em] text-[#E32636] mb-6">
              Index
            </h3>
            <ul className="space-y-3 text-[16px]">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => scrollTo(e, link.href)}
                    className="text-[#B0B0B0] hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Clubs */}
          <div className="lg:col-span-3 space-y-6">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.26em] text-[#E32636]">
              Clubs
            </h3>
            {BRANCHES.map((b) => (
              <div key={b.id} className="space-y-1.5">
                <a
                  href={b.mapsUrl}
                  className="inline-flex items-center gap-1.5 font-display text-2xl uppercase text-white hover:text-[#E32636] transition-colors"
                >
                  {b.name}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <p className="text-[15px] text-[#A0A0A0] leading-relaxed">{b.address}</p>
              </div>
            ))}
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-5">
            <h3 className="text-[12px] font-bold uppercase tracking-[0.26em] text-[#E32636]">
              Direct
            </h3>
            <div className="space-y-3 text-[16px] text-[#B0B0B0]">
              <a
                href={`mailto:${BRAND_CONTACT.email}`}
                className="block hover:text-white transition-colors break-all"
              >
                {BRAND_CONTACT.email}
              </a>
              <a
                href={BRAND_CONTACT.phoneHref}
                className="block text-white font-semibold hover:text-[#E32636] transition-colors"
              >
                {BRAND_CONTACT.phoneDisplay}
              </a>
              <p className="text-[13px] uppercase tracking-[0.18em] text-white/60 pt-1">
                Open Daily · {BRAND_CONTACT.hours}
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 pt-2 text-[12px] font-bold uppercase tracking-[0.2em] text-[#E32636] hover:text-white transition-colors"
              >
                Staff &amp; Member Portal
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Monumental Wordmark */}
        <div className="pt-12 pb-6 overflow-hidden select-none" aria-hidden="true">
          <div className="font-display font-extrabold uppercase text-center leading-[0.82] tracking-[0.04em] text-[clamp(3.2rem,14vw,13rem)] text-white/[0.045]">
            LEON MAESTRO
          </div>
        </div>

        {/* Copyright */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] uppercase tracking-[0.2em] text-[#A0A0A0]">
          <p>© {new Date().getFullYear()} LMF — Leon Maestro De Fitness. All rights reserved.</p>
          <p className="text-white/50">Demo Concept Redesign · LMF Brand Identity</p>
        </div>
      </div>
    </footer>
  );
}
