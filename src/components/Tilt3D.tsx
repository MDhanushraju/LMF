import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface Tilt3DProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  scaleOnHover?: number;
}

/**
 * Lightweight GPU-only 3D tilt container.
 * Uses pure compositor transforms (no radial-gradient glare repaints, no blur).
 * Automatically inert on touch/coarse-pointer devices for zero mobile lag.
 */
export function Tilt3D({
  children,
  className = '',
  maxTilt = 4,
  scaleOnHover = 1.01,
}: Tilt3DProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const rotateX = useMotionValue(0);
  const rotateY = useMotionValue(0);
  const scale = useMotionValue(1);

  const springCfg = { stiffness: 300, damping: 28, mass: 0.5 };
  const sRotateX = useSpring(rotateX, springCfg);
  const sRotateY = useSpring(rotateY, springCfg);
  const sScale = useSpring(scale, springCfg);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;

    rotateY.set(px * maxTilt * 2);
    rotateX.set(-py * maxTilt * 2);
    scale.set(scaleOnHover);
  };

  const handleLeave = () => {
    rotateX.set(0);
    rotateY.set(0);
    scale.set(1);
  };

  return (
    <div style={{ perspective: '1000px' }} className={`relative ${className}`}>
      <motion.div
        ref={ref}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        style={{
          rotateX: sRotateX,
          rotateY: sRotateY,
          scale: sScale,
        }}
        className="relative h-full w-full"
      >
        {children}
      </motion.div>
    </div>
  );
}
