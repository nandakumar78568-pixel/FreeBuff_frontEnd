import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  ExternalLink,
  FilePlus2,
  Files,
  Filter,
  Plus,
  RefreshCw,
  ScanSearch,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspaceData, type EnrichedDocument } from '@/hooks/useApplicationsData';
import { analysisApi, applicationsApi, documentsApi, parseApiError } from '@/services/api';
import type { CategoryView, DocumentStatus, DocumentType } from '@/types/api';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CardSkeleton, EmptyState, ErrorBanner } from '@/components/common/Feedback';
import {
  canAccessApplications,
  canReview,
  formatBytes,
  formatDate,
  formatDocType,
  shortId,
} from '@/utils/format';

const DOC_STATUSES: DocumentStatus[] = [
  'VERIFIED',
  'VERIFICATION_PENDING',
  'MANUAL_REVIEW_REQUIRED',
  'MISMATCH_DETECTED',
  'EXPIRED',
  'SOURCE_UNAVAILABLE',
];

export default function DocumentsPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const [searchParams] = useSearchParams();
  const { applications, documents, loading, error, reload } = useWorkspaceData(user?.role);

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [deleteTarget, setDeleteTarget] = useState<EnrichedDocument | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<'type' | 'version' | 'uploaded' | 'status'>('uploaded');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // New application modal (for APPLICANT)
  const [newAppOpen, setNewAppOpen] = useState(false);
  const newAppDialogRef = useRef<HTMLDialogElement>(null);
  const newAppTitleId = useId();
  const [categories, setCategories] = useState<CategoryView[]>([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [year, setYear] = useState(new Date().getFullYear());
  const [creatingApp, setCreatingApp] = useState(false);

  useEffect(() => {
    const dialog = newAppDialogRef.current;
    if (!dialog) return;
    if (newAppOpen && !dialog.open) dialog.showModal();
    else if (!newAppOpen && dialog.open) dialog.close();
  }, [newAppOpen]);

  useEffect(() => {
    const q = searchParams.get('q');
    if (q !== null) setQuery(q);
  }, [searchParams]);

  useEffect(() => {
    if (newAppOpen && categories.length === 0) {
      applicationsApi
        .categories()
        .then((cats) => {
          setCategories(cats);
          if (cats[0]) setSelectedCat(cats[0].id);
        })
        .catch(() => {});
    }
  }, [newAppOpen, categories.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = documents.filter((doc) => {
      if (statusFilter !== 'ALL' && doc.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && doc.type !== typeFilter) return false;
      if (q) {
        const hay = `${formatDocType(doc.type)} ${doc.type} ${doc.id} ${doc.application.applicantName ?? ''} ${doc.application.categoryCode}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'type') return formatDocType(a.type).localeCompare(formatDocType(b.type)) * dir;
      if (sortKey === 'version') return (a.currentVersion - b.currentVersion) * dir;
      if (sortKey === 'status') return a.status.localeCompare(b.status) * dir;
      const timeA = a.versions?.[a.versions.length - 1]?.uploadedAt || a.createdAt || '';
      const timeB = b.versions?.[b.versions.length - 1]?.uploadedAt || b.createdAt || '';
      return timeA.localeCompare(timeB) * dir;
    });
  }, [documents, query, statusFilter, typeFilter, sortKey, sortDir]);

  const toggleSort = (key: 'type' | 'version' | 'uploaded' | 'status') => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'uploaded' ? 'desc' : 'asc');
    }
  };

  const renderSortIcon = (key: 'type' | 'version' | 'uploaded' | 'status') => {
    if (sortKey !== key) return <ArrowUpDown className="h-3 w-3 opacity-50" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3 w-3 text-accent-primary" />
    ) : (
      <ArrowDown className="h-3 w-3 text-accent-primary" />
    );
  };

  const uniqueTypes = useMemo(() => {
    const set = new Set<DocumentType>();
    documents.forEach((d) => set.add(d.type));
    return Array.from(set);
  }, [documents]);

  const handleDownloadLink = async (doc: EnrichedDocument) => {
    setBusyId(doc.id);
    try {
      const link = await documentsApi.createDownloadLink(doc.id, doc.currentVersion);
      window.open(link.url, '_blank', 'noopener,noreferrer');
      success('Signed download link generated', `Expires at ${formatDate(link.expiresAt)} (${link.storage})`);
    } catch (err) {
      toastError('Download link failed', parseApiError(err).detail);
    } finally {
      setBusyId(null);
    }
  };

  const handleStartVerification = async (doc: EnrichedDocument) => {
    setBusyId(doc.id);
    try {
      const req = await analysisApi.startVerification(doc.id);
      success('Source verification started', `Provider: ${req.provider} · Status: ${req.status}`);
      await reload();
    } catch (err) {
      toastError('Verification failed', parseApiError(err).detail);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await documentsApi.remove(deleteTarget.id);
      success('Document removed', `${formatDocType(deleteTarget.type)} was deleted.`);
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      toastError('Delete failed', parseApiError(err).detail);
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateApplication = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCat) return;
    setCreatingApp(true);
    try {
      const app = await applicationsApi.start(selectedCat, Number(year));
      success('Application created', `${app.categoryName} (${app.year}) is ready for uploads.`);
      setNewAppOpen(false);
      await reload();
    } catch (err) {
      toastError('Could not create application', parseApiError(err).detail);
    } finally {
      setCreatingApp(false);
    }
  };

  const handleSubmitApp = async (appId: string) => {
    setBusyId(appId);
    try {
      await applicationsApi.submit(appId);
      success('Application submitted', 'Moved into the processing and verification queue.');
      await reload();
    } catch (err) {
      toastError('Submission failed', parseApiError(err).detail);
    } finally {
      setBusyId(null);
    }
  };

  const handleDigiLocker = async () => {
    setBusyId('digilocker');
    try {
      const link = await analysisApi.startDigiLockerLink();
      window.open(link.authorizeUrl, '_blank', 'noopener,noreferrer');
      success('DigiLocker session initiated', 'Complete consent in the newly opened tab.');
    } catch (err) {
      toastError('DigiLocker unavailable', parseApiError(err).detail);
    } finally {
      setBusyId(null);
    }
  };

  if (!canAccessApplications(user?.role)) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-ink-primary">Document Workspace</h1>
        <EmptyState
          icon={Files}
          title={`Role ${user?.role} cannot list applicant documents`}
          description="Spring Boot restricts GET /api/v1/applications and /documents to APPLICANT, VERIFIER, and ADMISSION_OFFICER roles."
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
            Document Workspace
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Inspect document versions, trigger source verification, and launch AI analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={reload} disabled={loading} className="btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {user?.role === 'APPLICANT' && (
            <>
              <button
                type="button"
                onClick={handleDigiLocker}
                disabled={busyId === 'digilocker'}
                className="btn-secondary text-xs"
              >
                <ExternalLink className="h-3.5 w-3.5 text-accent-secondary" />
                Link DigiLocker
              </button>
              <button type="button" onClick={() => setNewAppOpen(true)} className="btn-secondary text-xs">
                <Plus className="h-3.5 w-3.5" />
                New Application
              </button>
              <Link to="/app/upload" className="btn-primary text-xs">
                <UploadCloud className="h-3.5 w-3.5" />
                Upload Document
              </Link>
            </>
          )}
        </div>
      </div>

      {error && (
        <ErrorBanner title={error.title} message={error.message} traceId={error.traceId} onRetry={reload} />
      )}

      {/* Applications Strip */}
      {applications.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {applications.slice(0, 6).map((app) => (
            <div key={app.id} className="surface-card flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-ink-primary">
                    {app.applicantName || app.categoryName}
                  </p>
                  <span className="font-mono text-[10px] text-ink-subtle">#{shortId(app.id)}</span>
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {app.categoryCode} · {app.year}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <StatusBadge status={app.status} />
                {user?.role === 'APPLICANT' &&
                  (app.status === 'DRAFT' || app.status === 'CORRECTION_REQUESTED') && (
                    <button
                      type="button"
                      onClick={() => handleSubmitApp(app.id)}
                      disabled={busyId === app.id}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-secondary hover:underline"
                    >
                      <Send className="h-3 w-3" /> Submit
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="surface-card flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by document type, applicant, category, or ID…"
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs text-ink-muted">
            <Filter className="h-3.5 w-3.5" />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="input-field w-auto py-2 text-xs"
          >
            <option value="ALL">All statuses</option>
            {DOC_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by document type"
            className="input-field w-auto py-2 text-xs"
          >
            <option value="ALL">All types</option>
            {uniqueTypes.map((t) => (
              <option key={t} value={t}>
                {formatDocType(t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <CardSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FilePlus2}
          title={documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
          description={
            documents.length === 0
              ? 'Start an application and upload PDF, JPG, or PNG credentials to run automated checks.'
              : 'Adjust your search query or status filters to see other documents.'
          }
          action={
            user?.role === 'APPLICANT' ? (
              <Link to="/app/upload" className="btn-primary text-xs">
                <UploadCloud className="h-3.5 w-3.5" />
                Upload First Document
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead>
                <tr className="border-b border-line-subtle bg-bg-secondary/60 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  <th
                    scope="col"
                    aria-sort={sortKey === 'type' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-5 py-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort('type')}
                      className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-ink-primary"
                    >
                      Document {renderSortIcon('type')}
                    </button>
                  </th>
                  <th scope="col" className="px-4 py-3.5">Application</th>
                  <th
                    scope="col"
                    aria-sort={sortKey === 'version' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-4 py-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort('version')}
                      className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-ink-primary"
                    >
                      Version {renderSortIcon('version')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={sortKey === 'uploaded' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-4 py-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort('uploaded')}
                      className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-ink-primary"
                    >
                      Uploaded {renderSortIcon('uploaded')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    aria-sort={sortKey === 'status' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-4 py-3.5"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-ink-primary"
                    >
                      Status {renderSortIcon('status')}
                    </button>
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {filtered.map((doc) => {
                  const latestVer = doc.versions?.[doc.versions.length - 1];
                  return (
                    <tr key={doc.id} className="transition hover:bg-bg-secondary/35">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-ink-primary">{formatDocType(doc.type)}</div>
                        <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-ink-subtle">
                          <span>{shortId(doc.id)}</span>
                          {latestVer && <span>· {formatBytes(latestVer.sizeBytes)}</span>}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-medium text-ink-primary">
                          {doc.application.applicantName || doc.application.categoryName}
                        </div>
                        <div className="text-[11px] text-ink-muted">
                          {doc.application.categoryCode} · {doc.application.year}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-md border border-line-strong bg-bg-secondary px-2 py-0.5 font-mono text-xs text-ink-primary">
                          v{doc.currentVersion}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-muted">
                        {formatDate(latestVer?.uploadedAt || doc.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/app/analysis?applicationId=${doc.applicationId}&documentId=${doc.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-accent-primary/30 bg-accent-primary/10 px-2.5 py-1.5 text-[11px] font-medium text-accent-primary transition hover:bg-accent-primary/20"
                          >
                            <ScanSearch className="h-3.5 w-3.5" />
                            Analyze
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDownloadLink(doc)}
                            disabled={busyId === doc.id}
                            title="Create signed download link"
                            className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:border-line-strong hover:text-ink-primary"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          {canReview(user?.role) && (
                            <button
                              type="button"
                              onClick={() => handleStartVerification(doc)}
                              disabled={busyId === doc.id}
                              title="Trigger source verification"
                              className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:border-accent-secondary/40 hover:text-accent-secondary"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {user?.role === 'APPLICANT' && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(doc)}
                              title="Delete document"
                              className="rounded-lg border border-line-subtle p-1.5 text-ink-muted transition hover:border-accent-danger/40 hover:text-accent-danger"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document?"
        description={
          deleteTarget
            ? `This permanently removes ${formatDocType(deleteTarget.type)} (v${deleteTarget.currentVersion}) from your application.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* New Application Modal */}
      <dialog
        ref={newAppDialogRef}
        aria-labelledby={newAppTitleId}
        {...({ closedby: creatingApp ? 'none' : 'any' } as Record<string, string>)}
        onCancel={(e) => {
          e.preventDefault();
          if (!creatingApp) setNewAppOpen(false);
        }}
        className="surface-card m-auto w-full max-w-md bg-bg-surface p-6 text-ink-primary backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      >
        <form onSubmit={handleCreateApplication} className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 id={newAppTitleId} className="font-display text-lg font-bold text-ink-primary">
              Start New Application
            </h1>
            <button
              type="button"
              onClick={() => setNewAppOpen(false)}
              disabled={creatingApp}
              aria-label="Close dialog"
              className="rounded-lg p-1 text-ink-muted hover:text-ink-primary"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">
              Admission Category
            </label>
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="input-field"
              required
              autoFocus
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Admission Year</label>
            <input
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input-field"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewAppOpen(false)}
              disabled={creatingApp}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={creatingApp || !selectedCat} className="btn-primary">
              {creatingApp ? 'Creating…' : 'Create Application'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
