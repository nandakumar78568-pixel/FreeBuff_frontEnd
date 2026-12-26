import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  FileBarChart2,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspaceData } from '@/hooks/useApplicationsData';
import { analysisApi, parseApiError, reportingApi } from '@/services/api';
import type { CertificateView, VerificationRequestView, VerificationStatus } from '@/types/api';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CardSkeleton, EmptyState, ErrorBanner } from '@/components/common/Feedback';
import { canAccessApplications, canReview, formatDateTime, shortId } from '@/utils/format';

export default function ReportsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const { applications, reports, loading, error, reload } = useWorkspaceData(user?.role, true);

  const [runningAppId, setRunningAppId] = useState<string | null>(null);
  const [manualQueue, setManualQueue] = useState<VerificationRequestView[]>([]);
  const [resolveNote, setResolveNote] = useState<Record<string, string>>({});
  const [resolveStatus, setResolveStatus] = useState<
    Record<string, Extract<VerificationStatus, 'VERIFIED' | 'MISMATCH_DETECTED' | 'EXPIRED'>>
  >({});
  const [certificates, setCertificates] = useState<Record<string, CertificateView>>({});

  const loadManualQueue = useCallback(async () => {
    if (!canReview(user?.role)) return;
    try {
      const res = await analysisApi.searchVerificationRequests({
        status: 'MANUAL_REVIEW_REQUIRED',
        page: 0,
        size: 20,
      });
      setManualQueue(res.items ?? []);
    } catch {
      setManualQueue([]);
    }
  }, [user?.role]);

  useEffect(() => {
    void loadManualQueue();
  }, [loadManualQueue]);

  useEffect(() => {
    applications
      .filter((a) => a.status === 'APPROVED')
      .forEach((app) => {
        reportingApi
          .certificate(app.id)
          .then((cert) => setCertificates((prev) => ({ ...prev, [app.id]: cert })))
          .catch(() => {});
      });
  }, [applications]);

  const handleRerun = async (appId: string) => {
    setRunningAppId(appId);
    try {
      await analysisApi.runValidation(appId);
      success('Validation run triggered', 'Refreshing report results…');
      await new Promise((r) => setTimeout(r, 900));
      await reload();
    } catch (err) {
      toastError('Validation failed', parseApiError(err).detail);
    } finally {
      setRunningAppId(null);
    }
  };

  const handleResolveManual = async (reqId: string) => {
    const note = (resolveNote[reqId] ?? '').trim();
    const outcome = resolveStatus[reqId] ?? 'VERIFIED';
    if (!note) {
      toastError('Note required', 'Document the manual verification outcome.');
      return;
    }
    try {
      await analysisApi.resolveVerification(reqId, outcome, note);
      success('Verification resolved', `Marked ${outcome}`);
      await loadManualQueue();
      await reload();
    } catch (err) {
      toastError('Resolution failed', parseApiError(err).detail);
    }
  };

  if (!canAccessApplications(user?.role)) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-ink-primary">Validation Reports</h1>
        <EmptyState
          icon={FileBarChart2}
          title="Restricted by backend role"
          description="Validation reports require APPLICANT, VERIFIER, or ADMISSION_OFFICER role access."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Validation Reports
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Structured rule compliance reports, manual source verification queue, and issued certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void reload();
            void loadManualQueue();
          }}
          disabled={loading}
          className="btn-secondary text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <ErrorBanner title={error.title} message={error.message} traceId={error.traceId} onRetry={reload} />
      )}

      {loading ? (
        <CardSkeleton rows={5} />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={FileBarChart2}
          title="No applications available"
          description="Structured compliance reports appear once an application is created and validated."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const rep = reports[app.id];
            const cert = certificates[app.id];
            return (
              <div key={app.id} className="surface-card p-5">
                <div className="flex flex-col justify-between gap-3 border-b border-line-subtle pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold text-ink-primary">
                        {app.applicantName || app.categoryName}
                      </h2>
                      <span className="font-mono text-[11px] text-ink-subtle">#{shortId(app.id)}</span>
                      <StatusBadge status={app.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {app.categoryCode} · {app.year}
                      {rep?.finishedAt ? ` · Last validated ${formatDateTime(rep.finishedAt)}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {cert && (
                      <Link
                        to="/verify"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-accent-secondary/35 bg-accent-secondary/10 px-3 py-1.5 font-mono text-[11px] text-accent-secondary"
                      >
                        <Award className="h-3.5 w-3.5" />
                        {cert.code}
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRerun(app.id)}
                      disabled={runningAppId === app.id}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Play className="h-3 w-3" />
                      {runningAppId === app.id ? 'Running…' : 'Run Validation'}
                    </button>
                  </div>
                </div>

                {!rep ? (
                  <p className="pt-4 text-xs text-ink-muted">
                    No validation report generated yet. Trigger a validation run above.
                  </p>
                ) : (
                  <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      {[
                        { label: 'Evaluated', value: rep.summary.rulesEvaluated, cls: 'text-ink-primary' },
                        { label: 'Passed', value: rep.summary.passed, cls: 'text-accent-secondary' },
                        { label: 'Failed', value: rep.summary.failed, cls: 'text-accent-danger' },
                        { label: 'N/A', value: rep.summary.notApplicable, cls: 'text-ink-muted' },
                        { label: 'Findings', value: rep.summary.findings, cls: 'text-accent-warn' },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-xl bg-bg-secondary/60 p-3 text-center">
                          <p className={`font-mono text-lg font-bold ${stat.cls}`}>{stat.value}</p>
                          <p className="text-[10px] uppercase tracking-wider text-ink-subtle">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {rep.rules.map((r) => (
                        <div
                          key={`${r.ruleCode}-${r.ruleVersion}`}
                          className="flex items-start justify-between gap-3 rounded-xl border border-line-subtle bg-bg-secondary/40 p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-ink-primary">
                              {r.ruleName}
                            </p>
                            <p className="font-mono text-[10px] text-ink-subtle">
                              {r.ruleCode} · v{r.ruleVersion}
                            </p>
                            {r.message && <p className="mt-1 text-xs text-ink-muted">{r.message}</p>}
                          </div>
                          <StatusBadge status={r.outcome} dot={false} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Verification Queue for Staff */}
      {canReview(user?.role) && (
        <div className="space-y-3 pt-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-accent-secondary" />
            <h2 className="font-display text-lg font-bold text-ink-primary">
              Manual Source Verification Queue
            </h2>
          </div>

          {manualQueue.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Manual queue is clear"
              description="No DigiLocker or QR fallback checks are waiting for human confirmation."
              className="py-8"
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {manualQueue.map((req) => (
                <div key={req.id} className="surface-card space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-ink-primary">
                      {req.provider} · #{shortId(req.documentId)}
                    </span>
                    <StatusBadge status={req.status} />
                  </div>
                  {req.detail && <p className="text-xs text-ink-muted">{req.detail}</p>}
                  <div className="flex gap-2">
                    <select
                      value={resolveStatus[req.id] ?? 'VERIFIED'}
                      onChange={(e) =>
                        setResolveStatus((p) => ({
                          ...p,
                          [req.id]: e.target.value as 'VERIFIED' | 'MISMATCH_DETECTED' | 'EXPIRED',
                        }))
                      }
                      className="input-field w-auto py-1.5 text-xs"
                    >
                      <option value="VERIFIED">VERIFIED</option>
                      <option value="MISMATCH_DETECTED">MISMATCH_DETECTED</option>
                      <option value="EXPIRED">EXPIRED</option>
                    </select>
                    <input
                      type="text"
                      value={resolveNote[req.id] ?? ''}
                      onChange={(e) => setResolveNote((p) => ({ ...p, [req.id]: e.target.value }))}
                      placeholder="Verification note…"
                      className="input-field py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleResolveManual(req.id)}
                    className="btn-primary w-full py-1.5 text-xs"
                  >
                    Resolve Manual Check
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
