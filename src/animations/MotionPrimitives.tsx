import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  ROLE_MOTION_PERSONALITY,
  getRoleTransition,
  dashboardStagger,
  kpiCardItem,
  memberIdentityVariant,
  trainerFloatingVariant,
  adminExecutivePanelVariant,
  ownerExecutiveVariant,
  type MotionRolePersonality,
} from './motionConfig';

/**
 * Role-personality page entrance frame.
 * Every role has its own subtle distinct motion signature while staying fast & non-blocking.
 */
export function RolePageFrame({
  role,
  routeKey,
  children,
}: {
  role: Exclude<MotionRolePersonality, 'public'>;
  routeKey: string;
  children: ReactNode;
}) {
  const cfg = ROLE_MOTION_PERSONALITY[role];
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: cfg.offsetY, x: cfg.offsetX }}
      animate={{ opacity: 1, y: 0, x: 0 }}
      transition={getRoleTransition(role)}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}

/** Staggered entrance container for Dashboard KPIs & panels (runs once on mount). */
export function DashboardStagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      variants={dashboardStagger}
      initial="hidden"
      animate="visible"
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function DashboardStaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={kpiCardItem} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Four distinct profile identity wrappers — never identical across roles.
 */
export function RoleProfileCard({
  role,
  children,
  className,
}: {
  role: 'owner' | 'admin' | 'trainer' | 'member';
  children: ReactNode;
  className?: string;
}) {
  const variant =
    role === 'member'
      ? memberIdentityVariant
      : role === 'trainer'
      ? trainerFloatingVariant
      : role === 'admin'
      ? adminExecutivePanelVariant
      : ownerExecutiveVariant;

  const hover =
    role === 'trainer'
      ? { y: -3 }
      : role === 'member'
      ? { scale: 1.005 }
      : undefined;

  return (
    <motion.div
      variants={variant}
      initial="hidden"
      animate="visible"
      whileHover={hover}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Restrained live pulse dot strictly for active attendance / live availability / device online indicators.
 */
export function LivePulseDot({ tone = 'green' }: { tone?: 'green' | 'red' | 'amber' | 'blue' }) {
  const color =
    tone === 'red'
      ? 'bg-[#E32636]'
      : tone === 'amber'
      ? 'bg-amber-400'
      : tone === 'blue'
      ? 'bg-sky-400'
      : 'bg-emerald-400';

  return (
    <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-60 ${color}`} />
      <span className={`relative inline-flex rounded-full h-2 w-2 ${color}`} />
    </span>
  );
}
