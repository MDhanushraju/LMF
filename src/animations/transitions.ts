import type { Transition } from 'framer-motion';
import { DURATION, EASE, ROLE_MOTION_PERSONALITY, type MotionRolePersonality } from './motionTokens';

export const transitionFast: Transition = {
  duration: DURATION.FAST,
  ease: EASE.STANDARD,
};

export const transitionStandard: Transition = {
  duration: DURATION.STANDARD,
  ease: EASE.STANDARD,
};

export const transitionEmphasis: Transition = {
  duration: DURATION.EMPHASIS,
  ease: EASE.EXECUTIVE,
};

export const transitionCinematic: Transition = {
  duration: DURATION.CINEMATIC,
  ease: EASE.EXECUTIVE,
};

export function getRoleTransition(role: MotionRolePersonality): Transition {
  const cfg = ROLE_MOTION_PERSONALITY[role];
  return { duration: cfg.duration, ease: cfg.ease };
}
