import { DOCUMENT_TYPES, type DocumentType, type Role } from '@/types/api';

export function formatDocType(type: DocumentType | string): string {
  const match = DOCUMENT_TYPES.find((d) => d.value === type);
  if (match) return match.label;
  return type
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function isPdfAllowedForType(type: DocumentType): boolean {
  return DOCUMENT_TYPES.find((d) => d.value === type)?.pdfAllowed ?? true;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, exp);
  return `${val.toFixed(exp === 0 ? 0 : 1)} ${units[exp]}`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const diffSec = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(iso);
}

export function formatEnumLabel(value?: string | null): string {
  if (!value) return '—';
  return value
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatConfidence(confidence?: number | null): string {
  if (confidence === undefined || confidence === null || Number.isNaN(confidence)) return 'N/A';
  const pct = confidence <= 1 ? confidence * 100 : confidence;
  return `${Math.round(pct)}%`;
}

export function confidencePercent(confidence?: number | null): number {
  if (confidence === undefined || confidence === null || Number.isNaN(confidence)) return 0;
  return Math.max(0, Math.min(100, confidence <= 1 ? confidence * 100 : confidence));
}

export function shortId(id?: string | null): string {
  if (!id) return '—';
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}

export function isStaffRole(role?: Role): boolean {
  return (
    role === 'VERIFIER' ||
    role === 'ADMISSION_OFFICER' ||
    role === 'ADMIN' ||
    role === 'AUDITOR'
  );
}

export function canAccessApplications(role?: Role): boolean {
  return role === 'APPLICANT' || role === 'VERIFIER' || role === 'ADMISSION_OFFICER';
}

export function canReview(role?: Role): boolean {
  return role === 'VERIFIER' || role === 'ADMISSION_OFFICER';
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
