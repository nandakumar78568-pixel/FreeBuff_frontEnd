import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  Gavel,
  Info,
  Play,
  RefreshCw,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspaceData } from '@/hooks/useApplicationsData';
import { analysisApi, documentsApi, parseApiError } from '@/services/api';
import type {
  DecisionOutcome,
  DecisionView,
  FindingEvidence,
  FindingView,
  ValidationReportView,
  ValidationRunView,
} from '@/types/api';
import { DocumentViewer } from '@/components/analysis/DocumentViewer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfidenceBar, EmptyState } from '@/components/common/Feedback';
import {
  canAccessApplications,
  canReview,
  cn,
  formatDateTime,
  formatDocType,
  formatEnumLabel,
} from '@/utils/format';

type InspectorTab = 'fields' | 'findings' | 'validation' | 'decision';

export default function AnalysisPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { applications, documents, loading: dataLoading, reload } = useWorkspaceData(user?.role);

  const [selectedAppId, setSelectedAppId] = useState(searchParams.get('applicationId') ?? '');
  const [selectedDocId, setSelectedDocId] = useState(searchParams.get('documentId') ?? '');
  const [selectedVersion, setSelectedVersion] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState<InspectorTab>('fields');
  const [selectedEvidenceIdx, setSelectedEvidenceIdx] = useState<number | null>(null);

  // Document binary state
  const [docBlob, setDocBlob] = useState<Blob | null>(null);
  const [docContentType, setDocContentType] = useState('');
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);

  // Per-application analysis data
  const [appFindings, setAppFindings] = useState<FindingView[]>([]);
  const [report, setReport] = useState<ValidationReportView | null>(null);
  const [decisions, setDecisions] = useState<DecisionView[]>([]);
  const [runningValidation, setRunningValidation] = useState(false);
  const [activeRun, setActiveRun] = useState<ValidationRunView | null>(null);
  const [requestingVerify, setRequestingVerify] = useState(false);

  // Disposition form
  const [dispositionComment, setDispositionComment] = useState<Record<string, string>>({});
  const [disposingId, setDisposingId] = useState<string | null>(null);

  // Human decision form
  const [outcome, setOutcome] = useState<DecisionOutcome>('APPROVE');
  const [decisionReason, setDecisionReason] = useState('');
  const [correctionDeadline, setCorrectionDeadline] = useState('');
  const [deciding, setDeciding] = useState(false);

  const appDocs = useMemo(
    () => documents.filter((d) => d.applicationId === selectedAppId),
    [documents, selectedAppId],
  );

  const activeDoc = useMemo(
    () => appDocs.find((d) => d.id === selectedDocId) ?? appDocs[0] ?? null,
    [appDocs, selectedDocId],
  );

  useEffect(() => {
    if (!selectedAppId && applications[0]) {
      setSelectedAppId(applications[0].id);
    }
  }, [applications, selectedAppId]);

  useEffect(() => {
    if (activeDoc && activeDoc.id !== selectedDocId) {
      setSelectedDocId(activeDoc.id);
      setSelectedVersion(activeDoc.currentVersion);
      setPage(1);
      setSelectedEvidenceIdx(null);
    }
  }, [activeDoc, selectedDocId]);

  // Fetch binary content for active document
  useEffect(() => {
    if (!activeDoc) {
      setDocBlob(null);
      setDocError(null);
      return;
    }
    let cancelled = false;
    setDocLoading(true);
    setDocError(null);
    documentsApi
      .fetchContentBlob(activeDoc.id, selectedVersion ?? activeDoc.currentVersion)
      .then(({ blob, contentType }) => {
        if (cancelled) return;
        setDocBlob(blob);
        setDocContentType(contentType);
      })
      .catch((err) => {
        if (!cancelled) setDocError(parseApiError(err).detail);
      })
      .finally(() => {
        if (!cancelled) setDocLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDoc, selectedVersion]);

  const loadAppAnalysis = useCallback(async (appId: string) => {
    if (!appId) return;
    const [fnd, rep, dec] = await Promise.all([
      analysisApi.listFindings(appId).catch(() => []),
      analysisApi.getValidationReport(appId).catch(() => null),
      analysisApi.decisionHistory(appId).catch(() => []),
    ]);
    setAppFindings(fnd);
    setReport(rep);
    setDecisions(dec);
  }, []);

  useEffect(() => {
    if (selectedAppId) {
      void loadAppAnalysis(selectedAppId);
    }
  }, [selectedAppId, loadAppAnalysis]);

  // Collect real evidence items from FindingView.evidence[] for the active document
  const docEvidence = useMemo<(FindingEvidence & { findingStatus: string; severity: string })[]>(() => {
    if (!activeDoc) return [];
    const list: (FindingEvidence & { findingStatus: string; severity: string })[] = [];
    for (const f of appFindings) {
      for (const ev of f.evidence || []) {
        if (!ev.documentId || ev.documentId === activeDoc.id || f.documentId === activeDoc.id) {
          list.push({ ...ev, findingStatus: f.status, severity: f.severity });
        }
      }
    }
    return list;
  }, [appFindings, activeDoc]);

  const docFindings = useMemo(
    () => appFindings.filter((f) => !f.documentId || f.documentId === activeDoc?.id),
    [appFindings, activeDoc],
  );

  const handleSelectEvidence = (idx: number) => {
    setSelectedEvidenceIdx(idx);
    const ev = docEvidence[idx];
    if (ev?.page && ev.page >= 1) setPage(ev.page);
  };

  const handleRunValidation = async () => {
    if (!selectedAppId) return;
    setRunningValidation(true);
    try {
      const run = await analysisApi.runValidation(selectedAppId);
      setActiveRun(run);
      success('Validation run started', `Evaluating active rules (${run.status})…`);

      // Poll up to 8 times
      let current = run;
      for (let i = 0; i < 8 && current.status === 'RUNNING'; i++) {
        await new Promise((r) => setTimeout(r, 900));
        current = await analysisApi.getValidationRun(run.id);
        setActiveRun(current);
      }

      await loadAppAnalysis(selectedAppId);
      await reload();
      success(
        `Validation ${current.status.toLowerCase()}`,
        `${current.rulesEvaluated} rules evaluated · ${current.findingCount} findings`,
      );
    } catch (err) {
      toastError('Validation failed', parseApiError(err).detail);
    } finally {
      setRunningValidation(false);
    }
  };

  const handleStartSourceVerification = async () => {
    if (!activeDoc) return;
    setRequestingVerify(true);
    try {
      const req = await analysisApi.startVerification(activeDoc.id);
      success('Source verification requested', `Provider: ${req.provider} · ${req.status}`);
      await reload();
    } catch (err) {
      toastError('Verification failed', parseApiError(err).detail);
    } finally {
      setRequestingVerify(false);
    }
  };

  const handleDisposeFinding = async (findingId: string, status: 'CONFIRMED' | 'DISMISSED') => {
    const comment = (dispositionComment[findingId] ?? '').trim();
    if (!comment) {
      toastError('Comment required', 'Provide a brief reviewer note before confirming or dismissing.');
      return;
    }
    setDisposingId(findingId);
    try {
      await analysisApi.disposeFinding(findingId, status, comment);
      success(`Finding ${status.toLowerCase()}`, 'Disposition recorded in audit trail.');
      await loadAppAnalysis(selectedAppId);
    } catch (err) {
      toastError('Disposition failed', parseApiError(err).detail);
    } finally {
      setDisposingId(null);
    }
  };

  const handleRecordDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAppId || !decisionReason.trim()) {
      toastError('Reason required', 'Every human decision must include a documented reason.');
      return;
    }
    setDeciding(true);
    try {
      const deadlineIso =
        outcome === 'REQUEST_CORRECTION' && correctionDeadline
          ? new Date(correctionDeadline).toISOString()
          : undefined;
      await analysisApi.recordDecision(selectedAppId, outcome, decisionReason.trim(), deadlineIso);
      success('Decision recorded', `Outcome: ${formatEnumLabel(outcome)}`);
      setDecisionReason('');
      setCorrectionDeadline('');
      await loadAppAnalysis(selectedAppId);
      await reload();
    } catch (err) {
      toastError('Decision failed', parseApiError(err).detail);
    } finally {
      setDeciding(false);
    }
  };

  if (!canAccessApplications(user?.role)) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-ink-primary">Document Analysis</h1>
        <EmptyState
          icon={ScanSearch}
          title={`Role ${user?.role} cannot inspect application documents`}
          description="Use VERIFIER, ADMISSION_OFFICER, or APPLICANT credentials to access the split-screen document inspection workspace."
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
            Intelligent Document Analysis
          </h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            Split-screen inspection with bounding-box evidence highlights, validation rules, and human decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedAppId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedAppId(id);
              setSelectedDocId('');
              setSearchParams(id ? { applicationId: id } : {});
            }}
            className="input-field w-auto min-w-[210px] py-2 text-xs"
            aria-label="Select application"
          >
            {applications.length === 0 && <option value="">No applications available</option>}
            {applications.map((a) => (
              <option key={a.id} value={a.id}>
                {a.applicantName || a.categoryName} ({a.categoryCode} · {a.status})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRunValidation}
            disabled={!selectedAppId || runningValidation}
            className="btn-primary py-2 text-xs"
          >
            {runningValidation ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            {runningValidation ? 'Validating…' : 'Run Validation'}
          </button>

          {canReview(user?.role) && activeDoc && (
            <button
              type="button"
              onClick={handleStartSourceVerification}
              disabled={requestingVerify}
              className="btn-secondary py-2 text-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" />
              Verify Source
            </button>
          )}
        </div>
      </div>

      {/* Live Validation Run Progress */}
      {activeRun && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent-primary/25 bg-accent-primary/10 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2.5">
            {activeRun.status === 'RUNNING' ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-accent-primary" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-accent-secondary" />
            )}
            <span className="font-semibold text-ink-primary">
              Validation Run {activeRun.status}
            </span>
            <span className="text-ink-muted">
              {activeRun.rulesEvaluated} rules evaluated · {activeRun.failedRules} failed ·{' '}
              {activeRun.findingCount} findings
            </span>
          </div>
          {activeRun.status !== 'RUNNING' && (
            <button
              type="button"
              onClick={() => setActiveRun(null)}
              className="text-[11px] font-medium text-ink-muted hover:text-ink-primary"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Document Switcher Pills */}
      {appDocs.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {appDocs.map((doc) => {
            const active = doc.id === activeDoc?.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setSelectedDocId(doc.id);
                  setSelectedVersion(doc.currentVersion);
                  setPage(1);
                  setSelectedEvidenceIdx(null);
                  setSearchParams({ applicationId: doc.applicationId, documentId: doc.id });
                }}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition',
                  active
                    ? 'border-accent-primary/50 bg-accent-primary/14 text-ink-primary'
                    : 'border-line-subtle bg-bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary',
                )}
              >
                <span>{formatDocType(doc.type)}</span>
                <span className="font-mono text-[10px] text-ink-subtle">v{doc.currentVersion}</span>
                <StatusBadge status={doc.status} dot={false} className="px-1.5 py-0 text-[10px]" />
              </button>
            );
          })}
        </div>
      )}

      {/* Split Workspace */}
      {!dataLoading && appDocs.length === 0 ? (
        <EmptyState
          icon={ScanSearch}
          title="No documents in this application"
          description="Select another application or upload credentials to begin visual inspection."
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* LEFT PANEL: Document Preview + Coordinates */}
          <div className="space-y-3 xl:col-span-7">
            <DocumentViewer
              blob={docBlob}
              contentType={docContentType}
              loading={docLoading}
              error={docError}
              page={page}
              onPageChange={setPage}
              highlights={docEvidence}
              selectedEvidenceIndex={selectedEvidenceIdx}
              onSelectEvidence={handleSelectEvidence}
            />

            {activeDoc && activeDoc.versions.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <span>Version:</span>
                {activeDoc.versions.map((v) => (
                  <button
                    key={v.versionNo}
                    type="button"
                    onClick={() => setSelectedVersion(v.versionNo)}
                    className={cn(
                      'rounded-lg border px-2.5 py-1 font-mono transition',
                      (selectedVersion ?? activeDoc.currentVersion) === v.versionNo
                        ? 'border-accent-secondary/50 bg-accent-secondary/12 text-accent-secondary'
                        : 'border-line-subtle bg-bg-surface hover:border-line-strong',
                    )}
                  >
                    v{v.versionNo}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT PANEL: Extracted Evidence, Findings, Validation & Decisions */}
          <div className="surface-card flex max-h-[720px] flex-col overflow-hidden xl:col-span-5">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-line-subtle bg-bg-secondary/50 p-1.5">
              {[
                { id: 'fields' as InspectorTab, label: 'Fields', icon: ClipboardCheck, count: docEvidence.length },
                { id: 'findings' as InspectorTab, label: 'Findings', icon: ShieldAlert, count: docFindings.length },
                { id: 'validation' as InspectorTab, label: 'Rules', icon: FileBarChart2, count: report?.rules.length ?? 0 },
                { id: 'decision' as InspectorTab, label: 'Decision', icon: Gavel, count: decisions.length },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={cn(
                      'flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium transition',
                      active
                        ? 'bg-bg-surface text-ink-primary shadow-sm'
                        : 'text-ink-muted hover:text-ink-primary',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.label}</span>
                    <span className="rounded bg-ink-muted/15 px-1 font-mono text-[9px]">{t.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {/* TAB: Extracted Fields (from FindingView.evidence[]) */}
              {activeTab === 'fields' && (
                <div className="space-y-3">
                  <div className="flex items-start gap-2 rounded-xl border border-accent-primary/25 bg-accent-primary/10 p-3 text-[11px] leading-relaxed text-ink-muted">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-primary" />
                    <span>
                      The Spring Boot backend stores OCR fields in{' '}
                      <code className="font-mono text-ink-primary">extracted_fields</code> internally
                      but exposes field values, confidence, and bounding boxes publicly through{' '}
                      <code className="font-mono text-ink-primary">FindingView.evidence[]</code>.
                      Click any evidence row with coordinates to highlight it on the document.
                    </span>
                  </div>

                  {docEvidence.length === 0 ? (
                    <EmptyState
                      icon={ClipboardCheck}
                      title="No field evidence exposed"
                      description="Run validation to populate rule checks and any anomaly evidence with page references and bounding boxes."
                      className="py-8"
                    />
                  ) : (
                    docEvidence.map((ev, idx) => {
                      const selected = selectedEvidenceIdx === idx;
                      return (
                        <button
                          key={`${ev.field}-${idx}`}
                          type="button"
                          onClick={() => handleSelectEvidence(idx)}
                          className={cn(
                            'w-full rounded-xl border p-3.5 text-left transition',
                            selected
                              ? 'border-accent-secondary/60 bg-accent-secondary/10'
                              : 'border-line-subtle bg-bg-secondary/50 hover:border-line-strong',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-semibold text-accent-secondary">
                              {ev.field || 'document_signal'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {ev.page && (
                                <span className="rounded bg-bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                                  p.{ev.page}
                                </span>
                              )}
                              <StatusBadge status={ev.severity} dot={false} />
                            </div>
                          </div>
                          <p className="mt-1.5 text-sm font-medium text-ink-primary">
                            {ev.value || 'No text value captured'}
                          </p>
                          <div className="mt-2.5">
                            <p className="mb-1 text-[10px] uppercase tracking-wider text-ink-subtle">
                              OCR Confidence
                            </p>
                            <ConfidenceBar value={ev.confidence} />
                          </div>
                          {ev.box && ev.box.length === 4 && (
                            <p className="mt-2 font-mono text-[10px] text-ink-subtle">
                              box: [{ev.box.join(', ')}]
                            </p>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {/* TAB: Findings */}
              {activeTab === 'findings' && (
                <div className="space-y-3">
                  {docFindings.length === 0 ? (
                    <EmptyState
                      icon={CheckCircle2}
                      title="No findings raised"
                      description="No advisory anomalies or rule failures are attached to this document."
                      className="py-8"
                    />
                  ) : (
                    docFindings.map((f) => (
                      <div
                        key={f.id}
                        className="rounded-xl border border-line-subtle bg-bg-secondary/50 p-3.5"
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
                        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{f.reason}</p>
                        {f.reviewComment && (
                          <p className="mt-2 rounded-lg bg-bg-surface px-2.5 py-1.5 text-[11px] text-ink-muted">
                            <strong className="text-ink-primary">Review note:</strong>{' '}
                            {f.reviewComment}
                          </p>
                        )}
                        {user?.role === 'VERIFIER' && f.status === 'OPEN' && (
                          <div className="mt-3 space-y-2 border-t border-line-subtle pt-3">
                            <input
                              type="text"
                              value={dispositionComment[f.id] ?? ''}
                              onChange={(e) =>
                                setDispositionComment((prev) => ({
                                  ...prev,
                                  [f.id]: e.target.value,
                                }))
                              }
                              placeholder="Required verifier comment…"
                              className="input-field py-1.5 text-xs"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={disposingId === f.id}
                                onClick={() => handleDisposeFinding(f.id, 'CONFIRMED')}
                                className="flex-1 rounded-lg border border-accent-danger/35 bg-accent-danger/12 px-3 py-1.5 text-xs font-semibold text-accent-danger transition hover:bg-accent-danger/20"
                              >
                                Confirm Anomaly
                              </button>
                              <button
                                type="button"
                                disabled={disposingId === f.id}
                                onClick={() => handleDisposeFinding(f.id, 'DISMISSED')}
                                className="flex-1 rounded-lg border border-accent-secondary/35 bg-accent-secondary/12 px-3 py-1.5 text-xs font-semibold text-accent-secondary transition hover:bg-accent-secondary/20"
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* TAB: Validation Rules */}
              {activeTab === 'validation' && (
                <div className="space-y-3">
                  {!report ? (
                    <EmptyState
                      icon={AlertCircle}
                      title="No validation report yet"
                      description="Click Run Validation above to execute active compliance rules."
                      className="py-8"
                    />
                  ) : (
                    <>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="rounded-xl bg-bg-secondary p-2.5 text-center">
                          <p className="font-mono text-lg font-bold text-accent-secondary">
                            {report.summary.passed}
                          </p>
                          <p className="text-[10px] text-ink-muted">Passed</p>
                        </div>
                        <div className="rounded-xl bg-bg-secondary p-2.5 text-center">
                          <p className="font-mono text-lg font-bold text-accent-danger">
                            {report.summary.failed}
                          </p>
                          <p className="text-[10px] text-ink-muted">Failed</p>
                        </div>
                        <div className="rounded-xl bg-bg-secondary p-2.5 text-center">
                          <p className="font-mono text-lg font-bold text-ink-muted">
                            {report.summary.notApplicable}
                          </p>
                          <p className="text-[10px] text-ink-muted">N/A</p>
                        </div>
                      </div>
                      {report.rules.map((r) => (
                        <div
                          key={`${r.ruleCode}-${r.ruleVersion}`}
                          className="rounded-xl border border-line-subtle bg-bg-secondary/45 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink-primary">{r.ruleName}</span>
                            <StatusBadge status={r.outcome} dot={false} />
                          </div>
                          <p className="mt-0.5 font-mono text-[10px] text-ink-subtle">
                            {r.ruleCode} · v{r.ruleVersion}
                          </p>
                          {r.message && <p className="mt-1.5 text-xs text-ink-muted">{r.message}</p>}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* TAB: Decisions */}
              {activeTab === 'decision' && (
                <div className="space-y-4">
                  {canReview(user?.role) && (
                    <form
                      onSubmit={handleRecordDecision}
                      className="space-y-3 rounded-xl border border-line-strong bg-bg-secondary/50 p-3.5"
                    >
                      <p className="text-xs font-semibold text-ink-primary">Record Human Decision</p>
                      <select
                        value={outcome}
                        onChange={(e) => setOutcome(e.target.value as DecisionOutcome)}
                        className="input-field py-2 text-xs"
                      >
                        <option value="REQUEST_CORRECTION">Request Correction</option>
                        {user?.role === 'ADMISSION_OFFICER' && (
                          <>
                            <option value="APPROVE">Approve Application</option>
                            <option value="REJECT">Reject Application</option>
                          </>
                        )}
                      </select>
                      {outcome === 'REQUEST_CORRECTION' && (
                        <input
                          type="datetime-local"
                          value={correctionDeadline}
                          onChange={(e) => setCorrectionDeadline(e.target.value)}
                          className="input-field py-2 text-xs"
                        />
                      )}
                      <textarea
                        rows={3}
                        required
                        value={decisionReason}
                        onChange={(e) => setDecisionReason(e.target.value)}
                        placeholder="Mandatory rationale (recorded permanently in audit trail)…"
                        className="input-field text-xs"
                      />
                      <button type="submit" disabled={deciding} className="btn-primary w-full py-2 text-xs">
                        {deciding ? 'Recording…' : 'Submit Decision'}
                      </button>
                    </form>
                  )}

                  <div className="space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                      Decision History
                    </p>
                    {decisions.length === 0 ? (
                      <p className="text-xs text-ink-muted">No decisions recorded yet.</p>
                    ) : (
                      decisions.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-xl border border-line-subtle bg-bg-secondary/45 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <StatusBadge status={d.outcome} />
                            <span className="text-[10px] text-ink-subtle">
                              {formatDateTime(d.decidedAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 text-xs text-ink-muted">{d.reason}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
