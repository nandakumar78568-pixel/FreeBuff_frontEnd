import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  KeyRound,
  Moon,
  ScrollText,
  Shield,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import {
  analysisApi,
  applicationsApi,
  authApi,
  parseApiError,
  reportingApi,
} from '@/services/api';
import type {
  AuditEventView,
  ConsentPurpose,
  ConsentView,
  RuleView,
  ServiceTokenView,
  UserAdminView,
} from '@/types/api';
import { StatusBadge } from '@/components/common/StatusBadge';
import { cn, formatDateTime, formatEnumLabel, shortId } from '@/utils/format';

const CONSENT_PURPOSES: ConsentPurpose[] = [
  'ADMISSION_PROCESSING',
  'DIGILOCKER_FETCH',
  'COMMUNICATIONS',
];

export default function SettingsPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const { success, error: toastError } = useToast();

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  // Applicant consents
  const [consents, setConsents] = useState<ConsentView[]>([]);

  // Admin / Auditor data
  const [rules, setRules] = useState<RuleView[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventView[]>([]);
  const [users, setUsers] = useState<UserAdminView[]>([]);
  const [serviceToken, setServiceToken] = useState<ServiceTokenView | null>(null);

  const isAdminOrAuditor = user?.role === 'ADMIN' || user?.role === 'AUDITOR';

  const loadRoleExtras = useCallback(async () => {
    if (user?.role === 'APPLICANT') {
      applicationsApi.listConsents().then(setConsents).catch(() => {});
    }
    if (isAdminOrAuditor) {
      analysisApi.listRules().then(setRules).catch(() => {});
      reportingApi
        .auditEvents({ page: 0, size: 15 })
        .then((res) => setAuditEvents(res.items ?? []))
        .catch(() => {});
    }
    if (user?.role === 'ADMIN') {
      reportingApi
        .listUsers({ page: 0, size: 20 })
        .then((res) => setUsers(res.items ?? []))
        .catch(() => {});
    }
  }, [user?.role, isAdminOrAuditor]);

  useEffect(() => {
    void loadRoleExtras();
  }, [loadRoleExtras]);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) return;
    setSavingPw(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      success('Password updated', 'Use your new password on the next sign-in.');
    } catch (err) {
      toastError('Password change failed', parseApiError(err).detail);
    } finally {
      setSavingPw(false);
    }
  };

  const handleGrantConsent = async (purpose: ConsentPurpose) => {
    try {
      await applicationsApi.grantConsent(purpose);
      success('Consent granted', formatEnumLabel(purpose));
      await loadRoleExtras();
    } catch (err) {
      toastError('Consent update failed', parseApiError(err).detail);
    }
  };

  const handleWithdrawConsent = async (id: string) => {
    try {
      await applicationsApi.withdrawConsent(id);
      success('Consent withdrawn');
      await loadRoleExtras();
    } catch (err) {
      toastError('Could not withdraw consent', parseApiError(err).detail);
    }
  };

  const handleIssueServiceToken = async () => {
    try {
      const tok = await reportingApi.issueServiceToken();
      setServiceToken(tok);
      success('Service token issued', 'Copy it now — it is shown only once.');
    } catch (err) {
      toastError('Token issuance failed', parseApiError(err).detail);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
          Settings &amp; Governance
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Account profile, appearance preferences, privacy consents, compliance rules, and audit trail.
        </p>
      </div>

      {/* Profile + Appearance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <User className="h-4 w-4 text-accent-primary" />
            <h2 className="font-display text-base font-semibold text-ink-primary">Profile</h2>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Name</dt>
              <dd className="mt-0.5 font-medium text-ink-primary">{user?.name}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Role</dt>
              <dd className="mt-0.5">
                <StatusBadge status={user?.role ?? 'UNKNOWN'} tone="violet" />
              </dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Email</dt>
              <dd className="mt-0.5 font-mono text-xs text-ink-muted">{user?.email || '—'}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Mobile</dt>
              <dd className="mt-0.5 font-mono text-xs text-ink-muted">{user?.mobile || '—'}</dd>
            </div>
          </dl>
        </div>

        <div className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-4 w-4 text-accent-secondary" />
            ) : (
              <Sun className="h-4 w-4 text-accent-warn" />
            )}
            <h2 className="font-display text-base font-semibold text-ink-primary">Appearance</h2>
          </div>
          <p className="text-xs text-ink-muted">
            Switch between the signature dark intelligence interface and high-contrast light mode.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(['dark', 'light'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                className={cn(
                  'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium capitalize transition',
                  theme === t
                    ? 'border-accent-primary bg-accent-primary/14 text-ink-primary'
                    : 'border-line-subtle bg-bg-secondary text-ink-muted hover:border-line-strong',
                )}
              >
                {t === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                {t} Mode
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Password Change */}
      {user?.role !== 'APPLICANT' && (
        <form onSubmit={handlePasswordChange} className="surface-card max-w-2xl space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-accent-primary" />
            <h2 className="font-display text-base font-semibold text-ink-primary">Change Password</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="input-field"
            />
            <input
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={savingPw} className="btn-primary text-xs">
            {savingPw ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      )}

      {/* Applicant Consents */}
      {user?.role === 'APPLICANT' && (
        <div className="surface-card space-y-4 p-6">
          <div className="flex items-center gap-2.5">
            <Shield className="h-4 w-4 text-accent-secondary" />
            <h2 className="font-display text-base font-semibold text-ink-primary">Privacy Consents</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {CONSENT_PURPOSES.map((purpose) => {
              const active = consents.find((c) => c.purpose === purpose && c.active);
              return (
                <div
                  key={purpose}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-line-subtle bg-bg-secondary/55 p-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-ink-primary">{formatEnumLabel(purpose)}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {active ? `Granted (${active.noticeVersion})` : 'Not granted'}
                    </p>
                  </div>
                  {active ? (
                    <button
                      type="button"
                      onClick={() => handleWithdrawConsent(active.id)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      Withdraw
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleGrantConsent(purpose)}
                      className="btn-primary py-1.5 text-xs"
                    >
                      Grant Consent
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Admin / Auditor: Rules & Audit Trail */}
      {isAdminOrAuditor && (
        <>
          <div className="surface-card space-y-4 p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Shield className="h-4 w-4 text-accent-primary" />
                <h2 className="font-display text-base font-semibold text-ink-primary">
                  Compliance Validation Rules ({rules.length})
                </h2>
              </div>
              {user?.role === 'ADMIN' && (
                <button type="button" onClick={handleIssueServiceToken} className="btn-secondary text-xs">
                  <KeyRound className="h-3.5 w-3.5" />
                  Issue AI Service Token
                </button>
              )}
            </div>

            {serviceToken && (
              <div className="rounded-xl border border-accent-secondary/35 bg-accent-secondary/10 p-3.5">
                <p className="text-[11px] font-semibold text-accent-secondary">
                  One-time SERVICE JWT (expires in {Math.round(serviceToken.expiresInSeconds / 86400)} days)
                </p>
                <p className="mt-1 break-all font-mono text-xs text-ink-primary">{serviceToken.token}</p>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-line-subtle text-[10px] uppercase tracking-wider text-ink-subtle">
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Severity</th>
                    <th className="py-2">Version</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {rules.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4 font-mono text-accent-secondary">{r.code}</td>
                      <td className="py-2.5 pr-4 font-medium text-ink-primary">{r.name}</td>
                      <td className="py-2.5 pr-4 text-ink-muted">{r.type}</td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge status={r.severity} dot={false} />
                      </td>
                      <td className="py-2.5 font-mono text-ink-muted">v{r.version}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {user?.role === 'ADMIN' && users.length > 0 && (
            <div className="surface-card space-y-4 p-6">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 text-accent-secondary" />
                <h2 className="font-display text-base font-semibold text-ink-primary">
                  Directory Users ({users.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-line-subtle text-[10px] uppercase tracking-wider text-ink-subtle">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Contact</th>
                      <th className="py-2 pr-4">Role</th>
                      <th className="py-2 pr-4">2FA</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line-subtle">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 pr-4 font-medium text-ink-primary">{u.name}</td>
                        <td className="py-2.5 pr-4 font-mono text-ink-muted">{u.email || u.mobile}</td>
                        <td className="py-2.5 pr-4">
                          <StatusBadge status={u.role} tone="violet" dot={false} />
                        </td>
                        <td className="py-2.5 pr-4 text-ink-muted">
                          {u.totpEnabled ? 'Enabled' : 'Pending'}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge status={u.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="surface-card space-y-4 p-6">
            <div className="flex items-center gap-2.5">
              <ScrollText className="h-4 w-4 text-accent-primary" />
              <h2 className="font-display text-base font-semibold text-ink-primary">
                Insert-Only Audit Trail
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-line-subtle text-[10px] uppercase tracking-wider text-ink-subtle">
                    <th className="py-2 pr-4">Action</th>
                    <th className="py-2 pr-4">Entity</th>
                    <th className="py-2 pr-4">Role</th>
                    <th className="py-2 pr-4">Details</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {auditEvents.map((ev) => (
                    <tr key={ev.id}>
                      <td className="py-2.5 pr-4 font-mono text-accent-secondary">{ev.action}</td>
                      <td className="py-2.5 pr-4 text-ink-muted">
                        {ev.entityType} {ev.entityId ? `#${shortId(ev.entityId)}` : ''}
                      </td>
                      <td className="py-2.5 pr-4 text-ink-muted">{ev.actorRole || '—'}</td>
                      <td className="max-w-xs truncate py-2.5 pr-4 text-ink-muted">{ev.details || '—'}</td>
                      <td className="py-2.5 font-mono text-ink-subtle">
                        {formatDateTime(ev.occurredAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
