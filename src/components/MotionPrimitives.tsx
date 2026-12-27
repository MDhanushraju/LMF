import { motion, type HTMLMotionProps } from 'framer-motion';
import type { ReactNode } from 'react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  y?: number;
}

export function Reveal({ children, delay = 0, y = 20, className = '', ...rest }: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.5, delay, ease: EDITORIAL_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface DepthRevealProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  tiltFrom?: number;
}

/**
 * Fast GPU-composited entrance (opacity + transform only — zero layout/filter cost).
 */
export function DepthReveal({
  children,
  delay = 0,
  tiltFrom: _tiltFrom,
  className = '',
  ...rest
}: DepthRevealProps) {
  void _tiltFrom;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface MaskHeadingProps {
  lines: ReactNode[];
  className?: string;
  delayBase?: number;
  as?: 'h1' | 'h2' | 'h3';
}

const headingContainerVariants = {
  hidden: {},
  visible: (delayBase: number) => ({
    transition: {
      staggerChildren: 0.07,
      delayChildren: delayBase,
    },
  }),
};

const headingLineVariants = {
  hidden: { y: '100%', opacity: 0 },
  visible: {
    y: '0%',
    opacity: 1,
    transition: { duration: 0.55, ease: EDITORIAL_EASE },
  },
};

export function MaskHeading({
  lines,
  className = '',
  delayBase = 0,
  as = 'h2',
}: MaskHeadingProps) {
  const MotionTag = as === 'h1' ? motion.h1 : as === 'h3' ? motion.h3 : motion.h2;
  return (
    <MotionTag
      className={className}
      variants={headingContainerVariants}
      custom={delayBase}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
    >
      {lines.map((line, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em] -mb-[0.08em]">
          <motion.span className="block" variants={headingLineVariants}>
            {line}
          </motion.span>
        </span>
      ))}
    </MotionTag>
  );
}

interface ImageRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function ImageReveal({ children, className = '', delay = 0.04 }: ImageRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: 0.55, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
