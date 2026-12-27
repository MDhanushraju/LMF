import type { Variants } from 'framer-motion';
import { DURATION, EASE, SPRING } from './motionTokens';

/** Dashboard staggered reveal container */
export const dashboardStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.04,
    },
  },
};

/** Individual KPI / card item inside a staggered dashboard */
export const kpiCardItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.STANDARD, ease: EASE.STANDARD },
  },
};

/** Calm Login Focus Reveal — distinct from Welcome Gate doors */
export const loginFocusPanel: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.42, ease: EASE.EXECUTIVE },
  },
};

/** Validation message slide-in */
export const validationReveal: Variants = {
  hidden: { opacity: 0, y: -6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE.STANDARD } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12 } },
};

/** Notification slide-and-stack card */
export const notificationSlide: Variants = {
  hidden: { opacity: 0, x: 18 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: DURATION.STANDARD, ease: EASE.ATHLETIC },
  },
  exit: { opacity: 0, x: 12, transition: { duration: DURATION.FAST } },
};

/** Chart container data reveal */
export const chartReveal: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: EASE.EXECUTIVE },
  },
};

/**
 * FOUR DISTINCT ROLE PROFILE TREATMENTS
 */

/** A. MEMBER PROFILE — Expandable identity card (fluid scale + progressive settle) */
export const memberIdentityVariant: Variants = {
  hidden: { opacity: 0, scale: 0.975, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRING.MEMBER_EXPAND,
  },
};

/** B. TRAINER PROFILE — Floating identity card (energetic upward lift) */
export const trainerFloatingVariant: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRING.TRAINER_FLOAT,
  },
};

/** C. VICE ADMIN PROFILE — Executive panel (structured horizontal glide) */
export const adminExecutivePanelVariant: Variants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.3, ease: EASE.STANDARD },
  },
};

/** D. OWNER PROFILE — Authoritative executive identity (restrained opacity settle) */
export const ownerExecutiveVariant: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.28, ease: EASE.EXECUTIVE },
  },
};
