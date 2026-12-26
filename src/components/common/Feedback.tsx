import type { ReactNode } from 'react';
import { AlertCircle, RefreshCw, type LucideIcon } from 'lucide-react';
import { cn, confidencePercent } from '@/utils/format';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="surface-card space-y-3 p-5">
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-bg-secondary/40 px-6 py-12 text-center',
        className,
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-line-strong bg-bg-surface text-accent-primary">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  title = 'Unable to load data',
  message,
  traceId,
  onRetry,
}: {
  title?: string;
  message: string;
  traceId?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-2xl border border-accent-danger/30 bg-accent-danger/10 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-accent-danger" />
        <div>
          <p className="text-sm font-semibold text-ink-primary">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">{message}</p>
          {traceId && (
            <p className="mt-1 font-mono text-[11px] text-ink-subtle">Trace ID: {traceId}</p>
          )}
        </div>
      </div>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary shrink-0 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function ConfidenceBar({ value, className }: { value?: number | null; className?: string }) {
  if (value === undefined || value === null || Number.isNaN(value)) {
    return <span className="font-mono text-xs text-ink-subtle">N/A</span>;
  }
  const pct = confidencePercent(value);
  const color =
    pct >= 85 ? 'bg-accent-secondary' : pct >= 65 ? 'bg-accent-warn' : 'bg-accent-danger';
  const textColor =
    pct >= 85 ? 'text-accent-secondary' : pct >= 65 ? 'text-accent-warn' : 'text-accent-danger';
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-muted/15">
        <div
          className={cn('h-full rounded-full transition-all duration-500', color)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={cn('font-mono text-[11px] font-medium tabular-nums', textColor)}>
        {Math.round(pct)}%
      </span>
    </div>
  );
}
