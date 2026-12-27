/**
 * LMF Gym — Central Motion Identity Tokens
 * Strictly GPU-friendly transform & opacity values.
 */

export const DURATION = {
  FAST: 0.14,      // 140ms — buttons, hover states, small badges
  STANDARD: 0.26,  // 260ms — tabs, cards, dropdowns, modals
  EMPHASIS: 0.48,  // 480ms — profile expansions, executive panels
  CINEMATIC: 0.76, // 760ms — Welcome Gate & public hero reveals
} as const;

export const EASE = {
  /** Authoritative smooth settle (Owner & Vice Admin) */
  EXECUTIVE: [0.22, 1, 0.36, 1] as [number, number, number, number],
  /** Crisp deceleration (tabs, modals, navigation) */
  STANDARD: [0.2, 0.8, 0.2, 1] as [number, number, number, number],
  /** Energetic athletic snap (Trainer & Workout UI) */
  ATHLETIC: [0.16, 1, 0.3, 1] as [number, number, number, number],
  /** Fluid gentle glide (Member Portal) */
  FLUID: [0.25, 0.46, 0.45, 0.94] as [number, number, number, number],
} as const;

export const SPRING = {
  TAB_PILL: { type: 'spring' as const, stiffness: 430, damping: 34 },
  SIDEBAR_PILL: { type: 'spring' as const, stiffness: 380, damping: 32 },
  TRAINER_FLOAT: { type: 'spring' as const, stiffness: 280, damping: 24 },
  MEMBER_EXPAND: { type: 'spring' as const, stiffness: 320, damping: 28 },
  BUTTON_TAP: { type: 'spring' as const, stiffness: 520, damping: 30 },
} as const;

export type MotionRolePersonality = 'owner' | 'admin' | 'trainer' | 'member' | 'public';

export const ROLE_MOTION_PERSONALITY: Record<
  MotionRolePersonality,
  { duration: number; ease: [number, number, number, number]; offsetY: number; offsetX: number; label: string }
> = {
  owner: {
    duration: DURATION.STANDARD,
    ease: EASE.EXECUTIVE,
    offsetY: 8,
    offsetX: 0,
    label: 'Sophisticated, authoritative, restrained',
  },
  admin: {
    duration: DURATION.STANDARD,
    ease: EASE.STANDARD,
    offsetY: 0,
    offsetX: 10,
    label: 'Structured, precise, operational',
  },
  trainer: {
    duration: 0.32,
    ease: EASE.ATHLETIC,
    offsetY: 14,
    offsetX: 0,
    label: 'Dynamic, energetic, responsive',
  },
  member: {
    duration: 0.34,
    ease: EASE.FLUID,
    offsetY: 12,
    offsetX: 0,
    label: 'Personal, fluid, motivating',
  },
  public: {
    duration: DURATION.CINEMATIC,
    ease: EASE.EXECUTIVE,
    offsetY: 22,
    offsetX: 0,
    label: 'Cinematic, immersive, editorial',
  },
};
