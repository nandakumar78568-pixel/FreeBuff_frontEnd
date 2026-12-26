import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  ScanSearch,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspaceData } from '@/hooks/useApplicationsData';
import { documentsApi, parseApiError } from '@/services/api';
import {
  DOCUMENT_TYPES,
  MAX_UPLOAD_BYTES,
  type DocumentType,
  type DocumentView,
} from '@/types/api';
import { EmptyState } from '@/components/common/Feedback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn, formatBytes, formatDocType, isPdfAllowedForType } from '@/utils/format';

export default function UploadDocumentPage() {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();
  const { applications, documents, reload } = useWorkspaceData(user?.role);

  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedAppId, setSelectedAppId] = useState('');
  const [docType, setDocType] = useState<DocumentType>('TENTH_MARKSHEET');
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedDoc, setUploadedDoc] = useState<DocumentView | null>(null);

  const editableApps = useMemo(
    () => applications.filter((a) => a.status === 'DRAFT' || a.status === 'CORRECTION_REQUESTED'),
    [applications],
  );

  useEffect(() => {
    if (!selectedAppId && editableApps[0]) {
      setSelectedAppId(editableApps[0].id);
    }
  }, [editableApps, selectedAppId]);

  const existingForType = useMemo(
    () => documents.find((d) => d.applicationId === selectedAppId && d.type === docType),
    [documents, selectedAppId, docType],
  );

  const validateFile = useCallback(
    (candidate: File): string | null => {
      if (candidate.size === 0) return 'Selected file is empty.';
      if (candidate.size > MAX_UPLOAD_BYTES) {
        return `File exceeds the ${formatBytes(MAX_UPLOAD_BYTES)} backend upload limit.`;
      }
      const allowedPdf = isPdfAllowedForType(docType);
      const validMime = allowedPdf
        ? ['application/pdf', 'image/jpeg', 'image/png']
        : ['image/jpeg', 'image/png'];
      if (!validMime.includes(candidate.type)) {
        return allowedPdf
          ? 'Only PDF, JPG, and PNG files are accepted by the Core API.'
          : `${formatDocType(docType)} must be a JPG or PNG image (PDF is rejected by the backend).`;
      }
      return null;
    },
    [docType],
  );

  const acceptFile = (candidate: File | null) => {
    setUploadedDoc(null);
    if (!candidate) {
      setFile(null);
      setValidationError(null);
      return;
    }
    const err = validateFile(candidate);
    if (err) {
      setFile(null);
      setValidationError(err);
      return;
    }
    setValidationError(null);
    setFile(candidate);
  };

  useEffect(() => {
    if (file) {
      const err = validateFile(file);
      setValidationError(err);
    }
  }, [docType, file, validateFile]);

  const handleUpload = async () => {
    if (!selectedAppId || !file || validationError) return;
    setUploading(true);
    setProgress(5);
    setUploadedDoc(null);

    try {
      const result = existingForType
        ? await documentsApi.uploadVersion(existingForType.id, file, setProgress)
        : await documentsApi.upload(selectedAppId, docType, file, setProgress);

      setProgress(100);
      setUploadedDoc(result);
      setFile(null);
      success(
        existingForType ? 'New version uploaded' : 'Document uploaded',
        `${formatDocType(result.type)} v${result.currentVersion} passed intake checks.`,
      );
      await reload();
    } catch (err) {
      const apiErr = parseApiError(err);
      setValidationError(apiErr.detail);
      toastError('Upload rejected', apiErr.detail);
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  if (user?.role !== 'APPLICANT') {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-ink-primary">Upload Document</h1>
        <EmptyState
          icon={ShieldCheck}
          title="Applicant role required for uploads"
          description="POST /api/v1/applications/{applicationId}/documents is guarded by @PreAuthorize(&quot;hasRole('APPLICANT')&quot;) in DocumentController.java."
          action={
            <Link to="/app/documents" className="btn-secondary text-xs">
              Browse Documents
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          Upload Document
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Files are magic-byte verified, scanned by ClamAV, hashed with SHA-256, and stored with full
          version history.
        </p>
      </div>

      {editableApps.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No editable application found"
          description="Create a DRAFT application (or open one in CORRECTION_REQUESTED status) before uploading credentials."
          action={
            <Link to="/app/documents" className="btn-primary text-xs">
              Go to Documents
            </Link>
          }
        />
      ) : (
        <div className="surface-card space-y-6 p-6 sm:p-8">
          {/* Application + Type Selection */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="upload-app" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Target Application
              </label>
              <select
                id="upload-app"
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="input-field"
              >
                {editableApps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.categoryName} ({app.year}) — {app.status}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="upload-type" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Document Type
              </label>
              <select
                id="upload-type"
                value={docType}
                onChange={(e) => setDocType(e.target.value as DocumentType)}
                className="input-field"
              >
                {DOCUMENT_TYPES.map((dt) => (
                  <option key={dt.value} value={dt.value}>
                    {dt.label} ({dt.provider} · {dt.pdfAllowed ? 'PDF/JPG/PNG' : 'JPG/PNG only'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {existingForType && (
            <div className="rounded-xl border border-accent-warn/30 bg-accent-warn/10 px-4 py-3 text-xs text-ink-primary">
              <strong>{formatDocType(docType)}</strong> already exists at{' '}
              <span className="font-mono">v{existingForType.currentVersion}</span>. Uploading here
              automatically creates <strong>v{existingForType.currentVersion + 1}</strong> via{' '}
              <code className="font-mono">POST /api/v1/documents/&#123;id&#125;/versions</code>.
            </div>
          )}

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const dropped = e.dataTransfer.files?.[0] ?? null;
              acceptFile(dropped);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
            }}
            className={cn(
              'relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition',
              dragActive
                ? 'border-accent-secondary bg-accent-secondary/10'
                : 'border-line-strong bg-bg-secondary/50 hover:border-accent-primary/60 hover:bg-bg-secondary',
            )}
          >
            <input
              ref={inputRef}
              type="file"
              accept={isPdfAllowedForType(docType) ? '.pdf,.jpg,.jpeg,.png' : '.jpg,.jpeg,.png'}
              className="hidden"
              onChange={(e) => acceptFile(e.target.files?.[0] ?? null)}
            />
            <motion.div
              animate={{ y: dragActive ? -4 : 0 }}
              className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-line-strong bg-bg-surface text-accent-primary shadow-soft"
            >
              <UploadCloud className="h-6 w-6" />
            </motion.div>
            <p className="font-display text-base font-semibold text-ink-primary">
              {file ? file.name : 'Drag & drop your document here, or click to browse'}
            </p>
            <p className="mt-1.5 text-xs text-ink-muted">
              {isPdfAllowedForType(docType) ? 'PDF, JPG, or PNG' : 'JPG or PNG only'} · Maximum{' '}
              {formatBytes(MAX_UPLOAD_BYTES)} · Unencrypted files only
            </p>

            {file && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent-secondary/35 bg-accent-secondary/10 px-3 py-1 text-xs text-accent-secondary"
              >
                <span className="font-mono">{formatBytes(file.size)}</span>
                <button
                  type="button"
                  onClick={() => acceptFile(null)}
                  className="rounded-full p-0.5 hover:bg-white/10"
                  aria-label="Remove selected file"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {validationError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-accent-danger/30 bg-accent-danger/10 p-3.5 text-xs text-accent-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Upload Progress */}
          {(uploading || progress > 0) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">
                  {uploading ? 'Uploading & running intake scan…' : 'Upload complete'}
                </span>
                <span className="font-mono font-semibold text-accent-secondary">{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-ink-muted/15">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.25 }}
                  className="h-full rounded-full bg-gradient-to-r from-accent-primary to-accent-secondary"
                />
              </div>
            </div>
          )}

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle pt-5">
            <span className="text-xs text-ink-subtle">
              Verification rail:{' '}
              <strong className="text-ink-muted">
                {DOCUMENT_TYPES.find((d) => d.value === docType)?.provider}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleUpload}
              disabled={!file || !selectedAppId || Boolean(validationError) || uploading}
              className="btn-primary px-6"
            >
              <UploadCloud className="h-4 w-4" />
              {uploading
                ? 'Uploading…'
                : existingForType
                  ? `Upload Version ${existingForType.currentVersion + 1}`
                  : 'Upload Document'}
            </button>
          </div>

          {/* Success Feedback */}
          {uploadedDoc && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-accent-secondary/35 bg-accent-secondary/10 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-secondary" />
                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    {formatDocType(uploadedDoc.type)} (v{uploadedDoc.currentVersion}) ready
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <StatusBadge status={uploadedDoc.status} />
                  </div>
                </div>
              </div>
              <Link
                to={`/app/analysis?applicationId=${uploadedDoc.applicationId}&documentId=${uploadedDoc.id}`}
                className="btn-primary shrink-0 text-xs"
              >
                <ScanSearch className="h-3.5 w-3.5" />
                Open in Analysis
              </Link>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
