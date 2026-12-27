import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import lionMark from '@/assets/images/lmf-lion-mark.png';

type GatePhase = 'idle' | 'closing' | 'sealed' | 'split';

interface GateTransitionContextValue {
  isTransitioning: boolean;
  triggerGate: (onMidpoint: () => void) => void;
}

const GateTransitionContext = createContext<GateTransitionContextValue | null>(null);

const EASE_DOOR_CLOSE: [number, number, number, number] = [0.65, 0, 0.35, 1];
const EASE_DOOR_OPEN: [number, number, number, number] = [0.76, 0, 0.24, 1];

export function GateTransitionProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<GatePhase>('idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const triggerGate = useCallback(
    (onMidpoint: () => void) => {
      if (phase !== 'idle') return;

      if (prefersReducedMotion) {
        onMidpoint();
        return;
      }

      clearTimers();
      setPhase('closing');

      // Swap route while the viewport is completely sealed behind the closed gates
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('sealed');
          onMidpoint();
        }, 420)
      );

      // Part the two obsidian gate doors outward to unveil the live destination page
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('split');
        }, 560)
      );

      // Unmount overlay cleanly once the doors clear the viewport
      timersRef.current.push(
        window.setTimeout(() => {
          setPhase('idle');
        }, 1260)
      );
    },
    [phase, prefersReducedMotion, clearTimers]
  );

  const isActive = phase !== 'idle';
  const isClosingOrSealed = phase === 'closing' || phase === 'sealed';

  return (
    <GateTransitionContext.Provider value={{ isTransitioning: isActive, triggerGate }}>
      {children}

      <AnimatePresence>
        {isActive && (
          <motion.div
            key="lmf-gate-overlay"
            aria-hidden="true"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            className="fixed inset-0 z-[100] pointer-events-auto overflow-hidden select-none"
            style={{ perspective: '1400px' }}
          >
            {/* Subtle center ambient light reveal behind the parting doors */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={
                phase === 'sealed'
                  ? { opacity: 0.9 }
                  : phase === 'split'
                    ? { opacity: 0 }
                    : { opacity: 0 }
              }
              transition={{ duration: phase === 'split' ? 0.55 : 0.16, ease: 'easeOut' }}
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 46% 100% at 50% 50%, rgba(255,255,255,0.22) 0%, rgba(227,38,54,0.26) 24%, rgba(11,11,12,0) 70%)',
              }}
            />

            {/* LEFT GATE PANEL */}
            <motion.div
              initial={{ x: '-102%' }}
              animate={{ x: isClosingOrSealed ? '0%' : '-104%' }}
              transition={{
                duration: phase === 'closing' ? 0.38 : 0.64,
                ease: phase === 'closing' ? EASE_DOOR_CLOSE : EASE_DOOR_OPEN,
              }}
              className="absolute inset-y-0 left-0 w-1/2 bg-[#0B0B0C] overflow-hidden will-change-transform shadow-[24px_0_60px_-10px_rgba(0,0,0,0.95)]"
            >
              {/* Brushed dark architectural surface ribs */}
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    'linear-gradient(90deg, rgba(255,255,255,0.015) 0%, rgba(255,255,255,0.04) 92%, rgba(227,38,54,0.16) 100%), repeating-linear-gradient(90deg, transparent 0px, transparent 58px, rgba(255,255,255,0.018) 59px, rgba(255,255,255,0.018) 60px)',
                }}
              />
              {/* Right inner bevel seam line */}
              <div className="absolute inset-y-0 right-0 w-[1.5px] bg-gradient-to-b from-transparent via-[#E32636] to-transparent opacity-90" />
              {/* Split center emblem (left half clipped cleanly on the seam) */}
              <div className="absolute top-1/2 right-0 -translate-y-1/2 translate-x-1/2 pointer-events-none opacity-85">
                <div className="h-24 w-24 rounded-full border border-white/15 bg-[#121214] flex items-center justify-center shadow-[0_0_50px_rgba(227,38,54,0.3)]">
                  <img src={lionMark} alt="" className="h-12 w-12 object-contain" />
                </div>
              </div>
            </motion.div>

            {/* RIGHT GATE PANEL */}
            <motion.div
              initial={{ x: '102%' }}
              animate={{ x: isClosingOrSealed ? '0%' : '104%' }}
              transition={{
                duration: phase === 'closing' ? 0.38 : 0.64,
                ease: phase === 'closing' ? EASE_DOOR_CLOSE : EASE_DOOR_OPEN,
              }}
              className="absolute inset-y-0 right-0 w-1/2 bg-[#0B0B0C] overflow-hidden will-change-transform shadow-[-24px_0_60px_-10px_rgba(0,0,0,0.95)]"
            >
              {/* Brushed dark architectural surface ribs */}
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    'linear-gradient(270deg, rgba(255,255,255,0.015) 0%, rgba(255,255,255,0.04) 92%, rgba(227,38,54,0.16) 100%), repeating-linear-gradient(90deg, transparent 0px, transparent 58px, rgba(255,255,255,0.018) 59px, rgba(255,255,255,0.018) 60px)',
                }}
              />
              {/* Left inner bevel seam line */}
              <div className="absolute inset-y-0 left-0 w-[1.5px] bg-gradient-to-b from-transparent via-[#E32636] to-transparent opacity-90" />
              {/* Split center emblem (right half clipped cleanly on the seam) */}
              <div className="absolute top-1/2 left-0 -translate-y-1/2 -translate-x-1/2 pointer-events-none opacity-85">
                <div className="h-24 w-24 rounded-full border border-white/15 bg-[#121214] flex items-center justify-center shadow-[0_0_50px_rgba(227,38,54,0.3)]">
                  <img src={lionMark} alt="" className="h-12 w-12 object-contain" />
                </div>
              </div>
            </motion.div>

            {/* Luminous center fissure beam that ignites when sealed and blooms as the gate opens */}
            <motion.div
              initial={{ opacity: 0, scaleY: 0.15, scaleX: 1 }}
              animate={
                phase === 'closing'
                  ? { opacity: 0.85, scaleY: 1, scaleX: 1 }
                  : phase === 'sealed'
                    ? { opacity: 1, scaleY: 1, scaleX: 1.8 }
                    : { opacity: 0, scaleY: 1, scaleX: 28 }
              }
              transition={{
                duration: phase === 'split' ? 0.56 : 0.24,
                ease: phase === 'split' ? EASE_DOOR_OPEN : 'easeOut',
              }}
              className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] pointer-events-none will-change-transform"
              style={{
                background:
                  'linear-gradient(180deg, rgba(227,38,54,0) 0%, rgba(227,38,54,0.95) 18%, rgba(255,255,255,1) 50%, rgba(227,38,54,0.95) 82%, rgba(227,38,54,0) 100%)',
                boxShadow: '0 0 28px 6px rgba(227,38,54,0.65), 0 0 12px 2px rgba(255,255,255,0.55)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </GateTransitionContext.Provider>
  );
}

export function useGateTransition() {
  const ctx = useContext(GateTransitionContext);
  if (!ctx) throw new Error('useGateTransition must be used inside GateTransitionProvider');
  return ctx;
}
