import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspaceData, type EnrichedFinding } from '@/hooks/useApplicationsData';
import { analysisApi, parseApiError } from '@/services/api';
import type { FindingStatusFilter } from '@/types/api';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CardSkeleton, ConfidenceBar, EmptyState, ErrorBanner } from '@/components/common/Feedback';
import {
  canAccessApplications,
  cn,
  formatDateTime,
  formatDocType,
  formatEnumLabel,
  shortId,
} from '@/utils/format';

const STATUS_TABS: FindingStatusFilter[] = [
  'ALL',
  'OPEN',
  'CONFIRMED',
  'DISMISSED',
  'SUPERSEDED',
];

export default function FindingsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const { findings, loading, error, reload } = useWorkspaceData(user?.role);

  const [statusFilter, setStatusFilter] = useState<FindingStatusFilter>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const counts = useMemo(() => {
    const map: Record<FindingStatusFilter, number> = {
      ALL: findings.length,
      OPEN: 0,
      CONFIRMED: 0,
      DISMISSED: 0,
      SUPERSEDED: 0,
    };
    for (const f of findings) {
      if (f.status === 'OPEN') map.OPEN += 1;
      else if (f.status === 'CONFIRMED') map.CONFIRMED += 1;
      else if (f.status === 'DISMISSED') map.DISMISSED += 1;
    }
    return map;
  }, [findings]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return findings.filter((f) => {
      if (statusFilter === 'SUPERSEDED') return false;
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (severityFilter !== 'ALL' && f.severity !== severityFilter) return false;
      if (q) {
        const hay = `${f.category} ${f.reason} ${f.application.applicantName ?? ''} ${f.application.categoryCode} ${f.document?.type ?? ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [findings, statusFilter, severityFilter, query]);

  const active: EnrichedFinding | null = useMemo(
    () => filtered.find((f) => f.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const handleDispose = async (status: 'CONFIRMED' | 'DISMISSED') => {
    if (!active) return;
    if (!comment.trim()) {
      toastError('Comment required', 'Enter a short review rationale before updating the finding.');
      return;
    }
    setSubmitting(true);
    try {
      await analysisApi.disposeFinding(active.id, status, comment.trim());
      success(`Finding ${status.toLowerCase()}`, 'Audit trail updated.');
      setComment('');
      await reload();
    } catch (err) {
      toastError('Disposition failed', parseApiError(err).detail);
    } finally {
      setSubmitting(false);
    }
  };

  if (!canAccessApplications(user?.role)) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-ink-primary">Findings Intelligence</h1>
        <EmptyState
          icon={ShieldAlert}
          title={`Role ${user?.role} cannot list application findings`}
          description="Spring Boot restricts GET /api/v1/applications/{id}/findings to APPLICANT, VERIFIER, and ADMISSION_OFFICER."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Findings Intelligence
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Investigate advisory AI signals and rule anomalies. Only human reviewers confirm or dismiss findings.
          </p>
        </div>
        <button type="button" onClick={reload} disabled={loading} className="btn-secondary text-xs">
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <ErrorBanner title={error.title} message={error.message} traceId={error.traceId} onRetry={reload} />
      )}

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {STATUS_TABS.map((tab) => {
          const activeTab = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition',
                activeTab
                  ? 'border-accent-primary/50 bg-accent-primary/14 text-ink-primary'
                  : 'border-line-subtle bg-bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary',
              )}
            >
              <span>{tab === 'ALL' ? 'All Findings' : tab}</span>
              <span className="rounded-md bg-ink-muted/15 px-1.5 py-0.5 font-mono text-[10px]">
                {counts[tab]}
              </span>
            </button>
          );
        })}
      </div>

      {statusFilter === 'SUPERSEDED' && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-accent-primary/25 bg-accent-primary/10 p-4 text-xs text-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-primary" />
          <span>
            The current Spring Boot <code className="font-mono text-ink-primary">FindingStatus</code>{' '}
            enum only defines <code className="font-mono">OPEN</code>,{' '}
            <code className="font-mono">CONFIRMED</code>, and{' '}
            <code className="font-mono">DISMISSED</code>. No backend records carry{' '}
            <code className="font-mono">SUPERSEDED</code> yet.
          </span>
        </div>
      )}

      {/* Search & Severity Filter */}
      <div className="surface-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search finding reason, category, applicant, or document…"
            className="input-field pl-9"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          aria-label="Filter by severity"
          className="input-field w-auto py-2 text-xs"
        >
          <option value="ALL">All severities</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </select>
      </div>

      {/* Master-Detail Investigation Console */}
      {loading ? (
        <CardSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={statusFilter === 'SUPERSEDED' ? 'No superseded findings' : 'No findings match your filters'}
          description={
            findings.length === 0
              ? 'No advisory anomalies or rule violations have been raised across accessible applications.'
              : 'Try broadening your search query or switching status tabs.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Findings List */}
          <div className="space-y-2.5 lg:col-span-5">
            {filtered.map((f) => {
              const selected = active?.id === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={cn(
                    'surface-card w-full p-4 text-left transition',
                    selected
                      ? 'border-accent-primary/60 bg-bg-elevated'
                      : 'hover:border-line-strong',
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink-primary">
                      {formatEnumLabel(f.category)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={f.severity} dot={false} />
                      <StatusBadge status={f.status} />
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                    {f.reason}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-subtle">
                    <span>
                      {f.document ? formatDocType(f.document.type) : f.application.categoryCode}
                    </span>
                    <span className="font-mono">{shortId(f.id)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail Panel */}
          {active && (
            <div className="surface-card space-y-5 p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line-subtle pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-ink-primary">
                      {formatEnumLabel(active.category)}
                    </h2>
                    {active.advisory && (
                      <span className="rounded-md border border-accent-primary/30 bg-accent-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-accent-primary">
                        Advisory
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-ink-subtle">
                    Finding {active.id} · Raised {formatDateTime(active.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={active.severity} dot={false} />
                  <StatusBadge status={active.status} />
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Rationale
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">{active.reason}</p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line-subtle bg-bg-secondary/50 p-3.5">
                  <p className="text-[10px] uppercase tracking-wider text-ink-subtle">Application</p>
                  <p className="mt-1 text-sm font-medium text-ink-primary">
                    {active.application.applicantName || active.application.categoryName}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {active.application.categoryCode} · {active.application.year}
                  </p>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-line-subtle bg-bg-secondary/50 p-3.5">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-ink-subtle">
                      Related Document
                    </p>
                    <p className="mt-1 text-sm font-medium text-ink-primary">
                      {active.document ? formatDocType(active.document.type) : 'Application-level'}
                    </p>
                  </div>
                  {active.documentId && (
                    <Link
                      to={`/app/analysis?applicationId=${active.applicationId}&documentId=${active.documentId}`}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      Inspect
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>

              {/* Evidence */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Evidence Payload ({active.evidence?.length ?? 0})
                </p>
                {!active.evidence || active.evidence.length === 0 ? (
                  <p className="text-xs text-ink-muted">No structured field evidence attached.</p>
                ) : (
                  <div className="space-y-2.5">
                    {active.evidence.map((ev, i) => (
                      <div
                        key={`${ev.field}-${i}`}
                        className="rounded-xl border border-line-subtle bg-bg-secondary/45 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-accent-secondary">
                            {ev.field || 'signal'}
                          </span>
                          <span className="font-mono text-[10px] text-ink-subtle">
                            {ev.page ? `Page ${ev.page}` : 'Page N/A'}
                            {ev.box && ev.box.length === 4 ? ` · [${ev.box.join(', ')}]` : ''}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-ink-primary">{ev.value || '—'}</p>
                        <div className="mt-2 max-w-[220px]">
                          <ConfidenceBar value={ev.confidence} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Existing Review */}
              {active.reviewComment && (
                <div className="rounded-xl border border-line-strong bg-bg-secondary/60 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                    Reviewer Disposition
                  </p>
                  <p className="mt-1 text-sm text-ink-primary">{active.reviewComment}</p>
                  <p className="mt-1 font-mono text-[10px] text-ink-subtle">
                    {formatDateTime(active.reviewedAt)}
                  </p>
                </div>
              )}

              {/* Verifier Action Form */}
              {user?.role === 'VERIFIER' && active.status === 'OPEN' && (
                <div className="space-y-3 border-t border-line-subtle pt-4">
                  <p className="text-xs font-semibold text-ink-primary">
                    Verifier Disposition (Required comment)
                  </p>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Explain why you confirm or dismiss this advisory finding…"
                    className="input-field text-xs"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDispose('CONFIRMED')}
                      className="rounded-xl border border-accent-danger/40 bg-accent-danger/15 px-4 py-2 text-xs font-semibold text-accent-danger transition hover:bg-accent-danger/25 disabled:opacity-50"
                    >
                      Confirm Finding
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleDispose('DISMISSED')}
                      className="rounded-xl border border-accent-secondary/40 bg-accent-secondary/15 px-4 py-2 text-xs font-semibold text-accent-secondary transition hover:bg-accent-secondary/25 disabled:opacity-50"
                    >
                      Dismiss Finding
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
