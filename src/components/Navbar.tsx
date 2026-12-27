import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Phone } from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import { BRAND_CONTACT } from '@/data/branches';
import { useScrollPosition } from '@/hooks/useScrollPosition';
import { useActiveSection } from '@/hooks/useActiveSection';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Our Story', href: '#story' },
  { label: 'Training', href: '#training' },
  { label: 'Coaches', href: '#coaches' },
  { label: 'Locations', href: '#locations' },
  { label: 'Reviews', href: '#reviews' },
];

const EASE_LUXURY: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Navbar() {
  const isScrolled = useScrollPosition(28);
  const [mobileOpen, setMobileOpen] = useState(false);

  const trackedIds = useMemo(
    () => [...NAV_LINKS.map((l) => l.href.replace('#', '')), 'contact'],
    []
  );
  const activeSection = useActiveSection(trackedIds, 'home');

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      const yOffset = id === 'home' ? 0 : Math.max(0, target.offsetTop - 92);
      window.scrollTo({ top: yOffset, behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Detached Luxury Floating Navbar */}
      <header className="fixed top-3 sm:top-4 left-0 right-0 z-50 px-3 sm:px-6 lg:px-10 pointer-events-none">
        <div
          className={`pointer-events-auto mx-auto w-full max-w-[1520px] h-[64px] lg:h-[72px] px-4 sm:px-6 lg:px-7 rounded-2xl border flex items-center justify-between gap-4 transition-[background-color,border-color,box-shadow] duration-300 ease-out ${
            isScrolled || mobileOpen
              ? 'bg-[#0B0B0C]/96 border-white/[0.16] shadow-[0_20px_48px_-14px_rgba(0,0,0,0.95)]'
              : 'bg-[#0B0B0C]/62 border-white/[0.12] shadow-[0_12px_32px_-16px_rgba(0,0,0,0.75)]'
          }`}
        >
          {/* Brand Left */}
          <a
            href="#home"
            onClick={(e) => handleLinkClick(e, '#home')}
            className="flex items-center gap-3 group shrink-0 rounded-[4px]"
            aria-label="LMF — Leon Maestro De Fitness Home"
          >
            <img
              src={lionMark}
              alt="LMF Lion Emblem"
              className="h-9 w-9 lg:h-10 lg:w-10 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span className="hidden sm:block h-6 w-[1px] bg-white/15" aria-hidden="true" />
            <div className="flex flex-col leading-none">
              <span className="font-display text-[1.5rem] lg:text-[1.65rem] font-bold tracking-[0.18em] text-white">
                L<span className="text-[#E32636]">M</span>F
              </span>
              <span className="hidden sm:block text-[9px] font-medium uppercase tracking-[0.24em] text-[#A0A0A0] mt-0.5">
                Leon Maestro De Fitness
              </span>
            </div>
          </a>

          {/* Center Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center h-full gap-1.5"
          >
            {NAV_LINKS.map((link) => {
              const id = link.href.replace('#', '');
              const isActive = activeSection === id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleLinkClick(e, link.href)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.15em] rounded-lg transition-colors duration-200 whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-white/68 hover:text-white hover:bg-white/[0.05]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="floating-nav-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#E32636]/16 border border-[#E32636]/55"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">
            <a
              href="#contact"
              onClick={(e) => handleLinkClick(e, '#contact')}
              aria-current={activeSection === 'contact' ? 'page' : undefined}
              className={`relative px-4 py-2 text-[13px] font-semibold uppercase tracking-[0.15em] rounded-lg transition-colors duration-200 whitespace-nowrap ${
                activeSection === 'contact'
                  ? 'text-white bg-[#E32636]/16 border border-[#E32636]/55'
                  : 'text-white/75 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              Contact Us
            </a>

            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-[#E32636] hover:bg-[#cf1e2d] hover:-translate-y-[1px] text-white px-6 py-2.5 lg:py-3 text-[12px] lg:text-[13px] font-bold uppercase tracking-[0.18em] rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.26)] transition-all duration-200 group whitespace-nowrap"
            >
              <span>Login</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="xl:hidden relative inline-flex flex-col items-center justify-center h-10 w-10 border border-white/20 hover:border-white/40 bg-white/[0.04] text-white transition-colors rounded-lg cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-panel"
          >
            <motion.span
              animate={mobileOpen ? { rotate: 45, y: 0 } : { rotate: 0, y: -4.5 }}
              transition={{ duration: 0.24, ease: EASE_LUXURY }}
              className="absolute block h-[1.5px] w-[18px] bg-white origin-center"
            />
            <motion.span
              animate={mobileOpen ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.18, ease: EASE_LUXURY }}
              className="absolute block h-[1.5px] w-[18px] bg-white origin-center"
            />
            <motion.span
              animate={mobileOpen ? { rotate: -45, y: 0 } : { rotate: 0, y: 4.5 }}
              transition={{ duration: 0.24, ease: EASE_LUXURY }}
              className={`absolute block h-[1.5px] w-[18px] origin-center ${
                mobileOpen ? 'bg-[#E32636]' : 'bg-white'
              }`}
            />
          </button>
        </div>
      </header>

      {/* Full-Screen Mobile Floating Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-navigation-panel"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: EASE_LUXURY }}
            className="fixed inset-0 z-40 bg-[#0B0B0C]/[0.99] flex flex-col justify-between pt-[104px] pb-8 px-6 sm:px-10 overflow-y-auto xl:hidden"
          >
            <nav
              aria-label="Mobile Navigation"
              className="flex flex-col border-t border-white/12 divide-y divide-white/[0.09]"
            >
              {[...NAV_LINKS, { label: 'Contact Us', href: '#contact' }].map((link, idx) => {
                const id = link.href.replace('#', '');
                const isActive = activeSection === id;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.href)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-4 flex items-center justify-between transition-all ${
                      isActive ? 'pl-5' : 'pl-0 hover:pl-2'
                    }`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-[3px] bg-[#E32636]"
                      />
                    )}
                    <span
                      className={`font-display text-[2.2rem] sm:text-4xl font-semibold uppercase tracking-[0.05em] ${
                        isActive ? 'text-white' : 'text-white/75'
                      }`}
                    >
                      {link.label}
                    </span>
                    <span
                      className={`text-xs font-semibold tracking-[0.2em] tabular-nums ${
                        isActive ? 'text-[#E32636]' : 'text-[#A0A0A0]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                  </a>
                );
              })}
            </nav>

            <div className="pt-6 space-y-5">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2.5 bg-[#E32636] hover:bg-[#cf1e2d] text-white px-7 py-4 text-sm font-bold uppercase tracking-[0.22em] transition-colors rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.24)]"
              >
                <span>Login</span>
                <ArrowUpRight className="h-4.5 w-4.5" />
              </Link>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm text-[#A0A0A0]">
                <a
                  href={BRAND_CONTACT.phoneHref}
                  className="inline-flex items-center gap-2 text-white hover:text-[#E32636] transition-colors"
                >
                  <Phone className="h-4 w-4 text-[#E32636]" />
                  {BRAND_CONTACT.phoneDisplay}
                </a>
                <p className="text-xs uppercase tracking-[0.2em]">
                  North &amp; East Club · {BRAND_CONTACT.hours}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
