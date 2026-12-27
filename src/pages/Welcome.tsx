import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowRight, Compass, UserCheck } from 'lucide-react';
import lionMark from '@/assets/images/lmf-lion-mark.png';
import luxuryHero from '@/assets/images/luxury-hero.jpg';
import { ROLE_HOME, useAuth } from '@/gms/AuthContext';
import { useGateTransition } from '@/components/GateTransition';

const EASE_LUXURY: [number, number, number, number] = [0.22, 1, 0.36, 1];

type CardChoice = 'new' | 'existing';

interface FloatingEntryCardProps {
  id: CardChoice;
  indexLabel: string;
  tag: string;
  icon: ReactNode;
  title: string;
  description: string;
  buttonLabel: string;
  variant: 'light-cta' | 'crimson-cta';
  floatDelay: number;
  floatDuration: number;
  floatOffset: number;
  entranceDelay: number;
  selected: CardChoice | null;
  disabled: boolean;
  onSelect: (id: CardChoice) => void;
}

function FloatingEntryCard({
  id,
  indexLabel,
  tag,
  icon,
  title,
  description,
  buttonLabel,
  variant,
  floatDelay,
  floatDuration,
  floatOffset,
  entranceDelay,
  selected,
  disabled,
  onSelect,
}: FloatingEntryCardProps) {
  const cardRef = useRef<HTMLButtonElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const scale = useMotionValue(1);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);

  const springCfg = { stiffness: 260, damping: 24, mass: 0.55 };
  const sRotateX = useSpring(rotateX, springCfg);
  const sRotateY = useSpring(rotateY, springCfg);
  const sScale = useSpring(scale, springCfg);

  const spotlightBg = useMotionTemplate`radial-gradient(420px circle at ${spotX}% ${spotY}%, ${
    variant === 'crimson-cta' ? 'rgba(227,38,54,0.18)' : 'rgba(255,255,255,0.11)'
  }, transparent 68%)`;

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled || prefersReducedMotion) return;
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    spotX.set(px * 100);
    spotY.set(py * 100);
    rotateY.set((px - 0.5) * 11);
    rotateX.set(-(py - 0.5) * 11);
    scale.set(1.02);
  };

  const handleMouseLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
  };

  const isSelected = selected === id;
  const isDismissed = selected !== null && selected !== id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 34 }}
      animate={
        isDismissed
          ? { opacity: 0, scale: 0.92, y: 20 }
          : isSelected
            ? { opacity: 1, scale: 1.03, y: 0 }
            : { opacity: 1, y: 0 }
      }
      transition={{
        duration: selected !== null ? 0.32 : 0.72,
        delay: selected !== null ? 0 : entranceDelay,
        ease: EASE_LUXURY,
      }}
      className="h-full"
      style={{ perspective: '1200px' }}
    >
      {/* Continuous subtle vertical floating layer (GPU-only transform) */}
      <motion.div
        animate={
          prefersReducedMotion || selected !== null
            ? { y: 0 }
            : { y: [0, floatOffset, 0] }
        }
        transition={
          prefersReducedMotion || selected !== null
            ? { duration: 0.2 }
            : {
                duration: floatDuration,
                delay: floatDelay,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="h-full will-change-transform"
      >
        <motion.button
          ref={cardRef}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(id)}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          whileTap={disabled ? undefined : { scale: 0.985 }}
          style={{
            rotateX: sRotateX,
            rotateY: sRotateY,
            scale: sScale,
            transformStyle: 'preserve-3d',
          }}
          className={`group relative w-full h-full text-left flex flex-col justify-between gap-8 sm:gap-10 p-7 sm:p-9 lg:p-11 rounded-[22px] bg-[#141416]/72 backdrop-blur-xl border overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E32636] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B0C] transition-[border-color,box-shadow,background-color] duration-300 ${
            isSelected
              ? 'border-[#E32636] bg-[#19191C]/90 shadow-[0_0_60px_-10px_rgba(227,38,54,0.55),0_32px_80px_-24px_rgba(0,0,0,0.98)]'
              : variant === 'crimson-cta'
                ? 'border-white/[0.14] hover:border-[#E32636]/75 hover:bg-[#18181B]/82 shadow-[0_32px_72px_-28px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.03),inset_0_1px_0_rgba(255,255,255,0.12)] hover:shadow-[0_36px_84px_-24px_rgba(0,0,0,0.98),0_0_42px_-16px_rgba(227,38,54,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]'
                : 'border-white/[0.14] hover:border-white/[0.34] hover:bg-[#18181B]/82 shadow-[0_32px_72px_-28px_rgba(0,0,0,0.95),0_0_0_1px_rgba(255,255,255,0.03),inset_0_1px_0_rgba(255,255,255,0.12)] hover:shadow-[0_36px_84px_-24px_rgba(0,0,0,0.98),0_0_42px_-18px_rgba(255,255,255,0.22),inset_0_1px_0_rgba(255,255,255,0.2)]'
          }`}
        >
          {/* Cursor-following glass spotlight sheen */}
          <motion.span
            aria-hidden="true"
            style={{ background: spotlightBg }}
            className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          />

          {/* Top specular accent edge */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] transition-opacity duration-300 ${
              variant === 'crimson-cta'
                ? 'bg-gradient-to-r from-transparent via-[#E32636] to-transparent opacity-60 group-hover:opacity-100'
                : 'bg-gradient-to-r from-transparent via-white/75 to-transparent opacity-35 group-hover:opacity-100'
            }`}
          />

          {/* Gate split preview: subtle vertical light seam igniting on the selected card right before the fullscreen gate closes */}
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={
              isSelected
                ? { opacity: [0, 1, 1], scaleY: [0.15, 1, 1] }
                : { opacity: 0, scaleY: 0.15 }
            }
            transition={{ duration: 0.28, ease: EASE_LUXURY }}
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] z-30"
            style={{
              background:
                'linear-gradient(180deg, rgba(227,38,54,0) 0%, rgba(227,38,54,1) 20%, rgba(255,255,255,1) 50%, rgba(227,38,54,1) 80%, rgba(227,38,54,0) 100%)',
              boxShadow: '0 0 24px 6px rgba(227,38,54,0.65)',
            }}
          />

          {/* Content Split Halves — glide subtly apart on click like a gate opening */}
          <motion.div
            animate={isSelected ? { x: -18, opacity: 0.35 } : { x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: EASE_LUXURY }}
            style={{ transform: 'translateZ(26px)' }}
            className="relative z-10 space-y-5 sm:space-y-6"
          >
            {/* Header row: index badge + icon */}
            <div className="flex items-center justify-between gap-4">
              <div
                className={`h-13 w-13 sm:h-14 sm:w-14 rounded-2xl border flex items-center justify-center transition-all duration-300 ${
                  variant === 'crimson-cta'
                    ? 'bg-[#E32636]/14 border-[#E32636]/40 text-[#E32636] group-hover:bg-[#E32636]/22 group-hover:border-[#E32636]/70 group-hover:shadow-[0_0_24px_-6px_rgba(227,38,54,0.6)]'
                    : 'bg-white/[0.07] border-white/[0.16] text-white group-hover:bg-white/[0.12] group-hover:border-white/[0.32]'
                }`}
              >
                {icon}
              </div>

              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em]">
                <span className={variant === 'crimson-cta' ? 'text-[#E32636]' : 'text-white/75'}>
                  {indexLabel}
                </span>
                <span className="h-[1px] w-4 bg-white/20" aria-hidden="true" />
                <span className="text-[#A0A0A0]">{tag}</span>
              </div>
            </div>

            {/* Title & Description */}
            <div className="space-y-2.5 sm:space-y-3">
              <h2 className="font-display text-[clamp(2.15rem,3vw,2.75rem)] font-extrabold uppercase tracking-[0.02em] leading-[0.95] text-white">
                {title}
              </h2>
              <p className="font-sans text-[15px] sm:text-[16.5px] text-[#B8B8BC] leading-[1.6] text-balance">
                {description}
              </p>
            </div>
          </motion.div>

          {/* CTA Button */}
          <motion.div
            animate={isSelected ? { x: 18, opacity: 0.35 } : { x: 0, opacity: 1 }}
            transition={{ duration: 0.3, ease: EASE_LUXURY }}
            style={{ transform: 'translateZ(34px)' }}
            className="relative z-10"
          >
            <div
              className={`h-[52px] sm:h-[56px] w-full rounded-xl px-4 lg:px-6 text-[12px] sm:text-[12.5px] lg:text-[13.5px] font-bold uppercase tracking-[0.12em] lg:tracking-[0.2em] whitespace-nowrap inline-flex items-center justify-center gap-2 transition-all duration-200 ${
                variant === 'crimson-cta'
                  ? 'bg-[#E32636] group-hover:bg-[#cf1e2d] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_14px_32px_-12px_rgba(227,38,54,0.8)]'
                  : 'bg-white group-hover:bg-neutral-100 text-[#0B0B0C] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_32px_-16px_rgba(255,255,255,0.3)]'
              }`}
            >
              <span>{buttonLabel}</span>
              <ArrowRight className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </motion.div>
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

export function Welcome() {
  const { user, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const { triggerGate, isTransitioning } = useGateTransition();
  const prefersReducedMotion = useReducedMotion();
  const [selected, setSelected] = useState<CardChoice | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Bypass welcome screen for authenticated users
  if (user) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }

  // If an existing session expired, send directly to login
  if (sessionExpired) {
    return <Navigate to="/login" replace state={{ sessionExpired: true }} />;
  }

  const handleSelect = (choice: CardChoice) => {
    if (selected !== null || isTransitioning) return;
    const target = choice === 'new' ? '/explore' : '/login';

    if (prefersReducedMotion) {
      navigate(target);
      return;
    }

    setSelected(choice);

    // Let the selected card expand & ignite its center seam briefly, then launch the fullscreen Gate Opening reveal
    timerRef.current = window.setTimeout(() => {
      triggerGate(() => navigate(target));
    }, 180);
  };

  return (
    <div className="relative min-h-[100svh] w-full bg-[#0B0B0C] text-white flex flex-col justify-between overflow-x-clip overflow-y-auto">
      {/* Cinematic Architectural Background Photography (Ken Burns breathing scale) */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.06, opacity: 0 }}
        animate={
          prefersReducedMotion
            ? { scale: 1.04, opacity: 0.28 }
            : { scale: [1.04, 1.09, 1.04], opacity: 0.3 }
        }
        transition={
          prefersReducedMotion
            ? { duration: 0.6 }
            : {
                opacity: { duration: 1.1, ease: EASE_LUXURY },
                scale: { duration: 24, repeat: Infinity, ease: 'easeInOut' },
              }
        }
        className="pointer-events-none fixed inset-0 will-change-transform"
      >
        <img
          src={luxuryHero}
          alt=""
          className="h-full w-full object-cover object-center grayscale-[28%] contrast-[1.08]"
        />
      </motion.div>

      {/* Deep obsidian cinematic vignette overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 82% 72% at 50% 44%, rgba(11,11,12,0.52) 0%, rgba(11,11,12,0.88) 62%, #0B0B0C 100%)',
        }}
      />

      {/* Subtle architectural grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '68px 68px',
          maskImage: 'radial-gradient(ellipse 72% 62% at 50% 48%, #000 28%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 72% 62% at 50% 48%, #000 28%, transparent 100%)',
        }}
      />

      {/* Subtle crimson ambient glow drifting behind the stage */}
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? { opacity: 0.65 }
            : { opacity: [0.48, 0.78, 0.48], scale: [1, 1.08, 1] }
        }
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed top-[18%] left-1/2 -translate-x-1/2 w-[920px] h-[540px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(227,38,54,0.16) 0%, rgba(227,38,54,0.04) 45%, transparent 72%)',
        }}
      />

      {/* Delicate corner architectural frame ticks */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-5 sm:inset-8 hidden sm:block">
        <span className="absolute top-0 left-0 h-6 w-6 border-t border-l border-[#E32636]/55" />
        <span className="absolute top-0 right-0 h-6 w-6 border-t border-r border-[#E32636]/55" />
        <span className="absolute bottom-0 left-0 h-6 w-6 border-b border-l border-[#E32636]/55" />
        <span className="absolute bottom-0 right-0 h-6 w-6 border-b border-r border-[#E32636]/55" />
      </div>

      {/* Minimal Top Brand Header */}
      <motion.header
        initial={{ opacity: 0, y: -14 }}
        animate={selected !== null ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: EASE_LUXURY }}
        className="relative z-10 w-full px-6 sm:px-10 pt-6 sm:pt-9 flex items-center justify-center"
      >
        <div className="inline-flex items-center gap-3.5">
          <img
            src={lionMark}
            alt="LMF Lion Emblem"
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain"
          />
          <span className="h-6 w-[1px] bg-white/18" aria-hidden="true" />
          <div className="flex flex-col leading-none">
            <span className="font-display text-[1.6rem] sm:text-[1.78rem] font-bold tracking-[0.18em] text-white">
              L<span className="text-[#E32636]">M</span>F
            </span>
            <span className="text-[9.5px] font-medium uppercase tracking-[0.26em] text-[#A0A0A0] mt-0.5">
              Leon Maestro De Fitness
            </span>
          </div>
        </div>
      </motion.header>

      {/* Main Centered Stage */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-5 sm:py-8">
        <div className="w-full max-w-[1000px] flex flex-col items-center">
          {/* Heading Block */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={
              selected !== null
                ? { opacity: 0, y: -18, scale: 0.97 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            transition={{ duration: selected !== null ? 0.28 : 0.65, delay: selected !== null ? 0 : 0.1, ease: EASE_LUXURY }}
            className="text-center max-w-3xl"
          >
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-full bg-white/[0.045] backdrop-blur-md border border-white/[0.11] text-[10px] sm:text-[11.5px] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.22em] text-[#E4E4E7] whitespace-nowrap mb-4 sm:mb-5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#E32636] shadow-[0_0_8px_#E32636] shrink-0" />
              Est. 2012 · Strength &amp; Transformation
            </div>

            <h1 className="font-display text-[clamp(2.8rem,6.2vw,4.9rem)] font-extrabold uppercase tracking-[0.01em] leading-[0.94] text-white">
              Your Fitness Journey
              <br />
              <span className="text-[#E32636]">Starts Here</span>
            </h1>

            <p className="mt-3.5 sm:mt-4 font-sans text-[15px] sm:text-[17.5px] text-[#C4C4C8] leading-[1.58] max-w-xl mx-auto text-balance">
              Every transformation begins with a single decision. Tell us where you&apos;re starting.
            </p>
          </motion.div>

          {/* Two Floating Glassmorphism Cards */}
          <div className="mt-7 sm:mt-11 w-full grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 lg:gap-8 items-stretch">
            <FloatingEntryCard
              id="new"
              indexLabel="01"
              tag="New User"
              icon={<Compass className="h-6 w-6" strokeWidth={1.85} />}
              title="New Here?"
              description="Discover a smarter way to train, transform and achieve your fitness goals."
              buttonLabel="Explore Now"
              variant="light-cta"
              floatOffset={-7}
              floatDuration={6.2}
              floatDelay={0}
              entranceDelay={0.2}
              selected={selected}
              disabled={selected !== null || isTransitioning}
              onSelect={handleSelect}
            />

            <FloatingEntryCard
              id="existing"
              indexLabel="02"
              tag="Existing User"
              icon={<UserCheck className="h-6 w-6" strokeWidth={1.85} />}
              title="Welcome Back"
              description="Your journey continues. Get back to your training and track your progress."
              buttonLabel="Login to Your Account"
              variant="crimson-cta"
              floatOffset={7}
              floatDuration={6.8}
              floatDelay={0.4}
              entranceDelay={0.28}
              selected={selected}
              disabled={selected !== null || isTransitioning}
              onSelect={handleSelect}
            />
          </div>
        </div>
      </main>

      {/* Subtle Bottom Signature */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={selected !== null ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.5, delay: selected !== null ? 0 : 0.42 }}
        className="relative z-10 w-full px-6 pb-8 sm:pb-10 flex items-center justify-center gap-3 text-[11px] sm:text-[12px] uppercase tracking-[0.24em] text-[#A0A0A0]/80"
      >
        <span>Kammanahalli</span>
        <span className="h-1 w-1 rounded-full bg-[#E32636]" aria-hidden="true" />
        <span>HRBR Layout</span>
      </motion.footer>
    </div>
  );
}
