import { cn, formatEnumLabel } from '@/utils/format';

type Tone = 'teal' | 'violet' | 'amber' | 'rose' | 'slate';

const TONE_CLASSES: Record<Tone, string> = {
  teal: 'bg-accent-secondary/12 text-accent-secondary border-accent-secondary/28',
  violet: 'bg-accent-primary/12 text-[#A79BFF] border-accent-primary/30',
  amber: 'bg-accent-warn/12 text-accent-warn border-accent-warn/28',
  rose: 'bg-accent-danger/12 text-accent-danger border-accent-danger/28',
  slate: 'bg-ink-muted/10 text-ink-muted border-line-strong',
};

const DOT_CLASSES: Record<Tone, string> = {
  teal: 'bg-accent-secondary',
  violet: 'bg-accent-primary',
  amber: 'bg-accent-warn',
  rose: 'bg-accent-danger',
  slate: 'bg-ink-muted',
};

function resolveTone(status: string): Tone {
  const s = status.toUpperCase();
  if (['VERIFIED', 'APPROVED', 'COMPLETED', 'PASS', 'ACTIVE', 'CONFIRMED_VALID'].includes(s)) {
    return 'teal';
  }
  if (['PROCESSING', 'RUNNING', 'UNDER_REVIEW', 'SUBMITTED', 'VERIFICATION_PENDING', 'PENDING'].includes(s)) {
    return 'violet';
  }
  if (['MANUAL_REVIEW_REQUIRED', 'CORRECTION_REQUESTED', 'MEDIUM', 'OPEN', 'SOURCE_UNAVAILABLE'].includes(s)) {
    return 'amber';
  }
  if (['MISMATCH_DETECTED', 'REJECTED', 'EXPIRED', 'FAILED', 'FAIL', 'HIGH', 'CONFIRMED', 'DISABLED'].includes(s)) {
    return 'rose';
  }
  if (['DISMISSED', 'SUPERSEDED', 'DRAFT', 'WITHDRAWN', 'NOT_APPLICABLE', 'LOW'].includes(s)) {
    return 'slate';
  }
  return 'slate';
}

export function StatusBadge({
  status,
  label,
  tone,
  dot = true,
  className,
}: {
  status: string;
  label?: string;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  const resolved = tone ?? resolveTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap',
        TONE_CLASSES[resolved],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[resolved])} />}
      {label ?? formatEnumLabel(status)}
    </span>
  );
}
