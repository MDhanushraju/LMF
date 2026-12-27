import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { DURATION, EASE, SPRING } from '@/animations/motionConfig';
import { cn } from '../utils';

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
      <div className="min-w-0">
        {eyebrow && (
          <div className="inline-flex items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.13em] text-[#E32636] mb-1.5">
            <span className="h-2 w-2 rounded-full bg-[#E32636]" />
            {eyebrow}
          </div>
        )}
        <h1 className="text-[1.9rem] sm:text-[2.25rem] font-bold tracking-[-0.03em] text-white leading-[1.08]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[15px] sm:text-[16px] text-[#A0A0A0] leading-relaxed max-w-3xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>
      )}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  trend,
  trendTone = 'positive',
  accent = false,
  sparkline,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: ReactNode;
  trend?: string;
  trendTone?: 'positive' | 'negative' | 'neutral';
  accent?: boolean;
  sparkline?: ReactNode;
}) {
  const trendStyles =
    trendTone === 'positive'
      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
      : trendTone === 'negative'
      ? 'bg-[#E32636]/10 text-[#ff6b78] border-[#E32636]/25'
      : 'bg-white/[0.05] text-[#A0A0A0] border-white/[0.08]';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: DURATION.FAST, ease: EASE.STANDARD }}
      className={cn(
        'gms-card-interactive rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 relative overflow-hidden group',
        accent && 'ring-1 ring-[#E32636]/30 border-[#E32636]/40'
      )}
    >
      {accent && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E32636]/90 via-[#E32636]/35 to-transparent"
        />
      )}

      <div className="flex items-start justify-between gap-3">
        <span className="text-[13.5px] sm:text-[14px] font-medium text-[#B4B4BC] leading-tight">
          {label}
        </span>
        <span
          className={cn(
            'h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-colors border',
            accent
              ? 'bg-[#E32636]/14 border-[#E32636]/30 text-[#E32636]'
              : 'bg-white/[0.045] border-white/[0.08] text-[#D4D4D8] group-hover:text-white'
          )}
        >
          {icon}
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[2.1rem] sm:text-[2.4rem] font-bold tracking-[-0.035em] text-white leading-none tabular-nums">
            {value}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {trend && (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md border text-[12px] font-semibold tabular-nums',
                  trendStyles
                )}
              >
                {trendTone === 'positive' && <ArrowUpRight className="h-3.5 w-3.5" />}
                {trendTone === 'negative' && <ArrowDownRight className="h-3.5 w-3.5" />}
                {trend}
              </span>
            )}
            {sub && <span className="text-[13px] text-[#8E8E93] truncate">{sub}</span>}
          </div>
        </div>
        {sparkline && <div className="w-[82px] h-[38px] shrink-0">{sparkline}</div>}
      </div>
    </motion.div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
  padded = true,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <div className={cn('gms-card rounded-2xl overflow-hidden', className)}>
      {(title || action) && (
        <div className="px-5 sm:px-6 pt-5 pb-4 flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3 border-b border-white/[0.06]">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="text-[18px] sm:text-[20px] font-semibold text-white tracking-[-0.02em] leading-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-1 text-[13.5px] text-[#8E8E93] leading-snug">{subtitle}</p>
            )}
          </div>
          {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
        </div>
      )}
      <div className={padded ? 'p-5 sm:p-6' : ''}>{children}</div>
    </div>
  );
}

export function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: 'green' | 'red' | 'amber' | 'blue' | 'grey';
}) {
  const styles: Record<typeof tone, { wrap: string; dot: string }> = {
    green: {
      wrap: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/25',
      dot: 'bg-emerald-400',
    },
    red: {
      wrap: 'bg-[#E32636]/14 text-[#ff6b78] border-[#E32636]/30',
      dot: 'bg-[#E32636]',
    },
    amber: {
      wrap: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
      dot: 'bg-amber-400',
    },
    blue: {
      wrap: 'bg-sky-500/12 text-sky-300 border-sky-500/25',
      dot: 'bg-sky-400',
    },
    grey: {
      wrap: 'bg-white/[0.06] text-[#B4B4BC] border-white/[0.1]',
      dot: 'bg-[#8E8E93]',
    },
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 text-[12.5px] font-medium rounded-full border whitespace-nowrap',
        styles[tone].wrap
      )}
    >
      <span className={cn('h-2 w-2 rounded-full shrink-0', styles[tone].dot)} />
      {label}
    </span>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId = 'segmented-pill',
  ariaLabel,
}: {
  options: { label: string; value: T; icon?: ReactNode }[];
  value: T;
  onChange: (val: T) => void;
  layoutId?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center gap-1 p-1.5 rounded-xl bg-[#141416] border border-white/[0.08] max-w-full overflow-x-auto"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative px-2.5 sm:px-4 py-2 rounded-lg text-[12.5px] sm:text-[14px] font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 sm:gap-2 cursor-pointer',
              active ? 'text-white' : 'text-[#8E8E93] hover:text-[#E4E4E7]'
            )}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING.TAB_PILL}
                className="absolute inset-0 rounded-lg bg-[#26262A] border border-white/[0.12] shadow-sm"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  maxWidth?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={{ duration: DURATION.STANDARD, ease: EASE.EXECUTIVE }}
            className={cn(
              'w-full bg-[#18181B] border border-white/[0.12] rounded-2xl shadow-[0_32px_90px_-20px_rgba(0,0,0,0.95)] overflow-hidden my-auto max-h-[92vh] flex flex-col',
              maxWidth
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-5 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0 bg-[#151517]">
              <div>
                <h2 className="text-[20px] font-semibold text-white tracking-[-0.02em]">
                  {title}
                </h2>
                {subtitle && <p className="text-[13.5px] text-[#8E8E93] mt-0.5">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="h-9 w-9 rounded-lg border border-white/[0.1] bg-white/[0.04] flex items-center justify-center text-[#A0A0A0] hover:text-white hover:bg-white/[0.09] transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Field({
  label,
  hint,
  children,
  error,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="block text-[13.5px] font-medium text-[#E4E4E7]">{label}</label>
        {hint && <span className="text-[12px] text-[#8E8E93]">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-[13px] text-[#ff6b78]">{error}</p>}
    </div>
  );
}

export const inputCls =
  'w-full h-12 bg-[#111113] border border-white/[0.12] hover:border-white/[0.2] focus:border-[#E32636] focus:ring-2 focus:ring-[#E32636]/20 rounded-xl px-4 text-[15.5px] text-white placeholder:text-[#63636A] outline-none transition-all';

export const selectCls =
  'w-full h-12 bg-[#111113] border border-white/[0.12] hover:border-white/[0.2] focus:border-[#E32636] focus:ring-2 focus:ring-[#E32636]/20 rounded-xl px-4 text-[15px] text-white outline-none transition-all cursor-pointer';

export const selectCompactCls =
  'w-full sm:w-auto min-w-[160px] h-11 bg-[#141416] border border-white/[0.11] hover:border-white/[0.22] focus:border-[#E32636] focus:ring-2 focus:ring-[#E32636]/20 rounded-xl px-4 text-[14.5px] font-medium text-white outline-none transition-all cursor-pointer';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-2 h-11 bg-[#E32636] hover:bg-[#cf1f2f] active:scale-[0.98] text-white px-5 rounded-xl text-[14.5px] font-semibold tracking-[-0.005em] transition-all cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_10px_24px_-12px_rgba(227,38,54,0.8)]';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-2 h-11 bg-white/[0.06] hover:bg-white/[0.11] active:scale-[0.98] border border-white/[0.11] text-white px-5 rounded-xl text-[14.5px] font-medium transition-all cursor-pointer whitespace-nowrap';

export const btnGhostCls =
  'inline-flex items-center justify-center gap-1.5 text-[#B4B4BC] hover:text-white hover:bg-white/[0.07] px-3.5 py-2 rounded-lg text-[14px] font-medium transition-colors cursor-pointer whitespace-nowrap';

export const tableThCls =
  'py-3.5 px-4 text-[12px] font-semibold uppercase tracking-[0.07em] text-[#8E8E93] bg-[#151517] border-b border-white/[0.07] whitespace-nowrap';

export const tableTdCls = 'py-4 px-4 text-[14.5px] text-[#E4E4E7]';
