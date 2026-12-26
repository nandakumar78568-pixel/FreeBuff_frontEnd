import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Files,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspaceData } from '@/hooks/useApplicationsData';
import { AnimatedNumber } from '@/components/common/AnimatedNumber';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CardSkeleton, EmptyState, ErrorBanner, Skeleton } from '@/components/common/Feedback';
import {
  canAccessApplications,
  formatDate,
  formatDocType,
  formatEnumLabel,
  formatRelativeTime,
} from '@/utils/format';

const STATUS_COLORS: Record<string, string> = {
  VERIFIED: '#27D7C5',
  APPROVED: '#27D7C5',
  VERIFICATION_PENDING: '#7867FF',
  PENDING: '#7867FF',
  PROCESSING: '#7867FF',
  UNDER_REVIEW: '#9B8CFF',
  SUBMITTED: '#7867FF',
  MANUAL_REVIEW_REQUIRED: '#F5B041',
  CORRECTION_REQUESTED: '#F5B041',
  SOURCE_UNAVAILABLE: '#F5B041',
  MISMATCH_DETECTED: '#FF5C72',
  EXPIRED: '#FF5C72',
  REJECTED: '#FF5C72',
  DRAFT: '#66708A',
};

export default function OverviewPage() {
  const { user } = useAuth();
  const { applications, documents, findings, reports, summary, loading, error, reload } =
    useWorkspaceData(user?.role, true);

  const metrics = useMemo(() => {
    const totalDocs = documents.length;
    const processedDocs = documents.filter((d) => d.status === 'VERIFIED').length;
    const pendingDocs = documents.filter(
      (d) => d.status === 'VERIFICATION_PENDING' || d.status === 'SOURCE_UNAVAILABLE',
    ).length;
    const attentionDocs = documents.filter(
      (d) =>
        d.status === 'MISMATCH_DETECTED' ||
        d.status === 'EXPIRED' ||
        d.status === 'MANUAL_REVIEW_REQUIRED',
    ).length;

    const openFindings =
      summary?.openFindings ?? findings.filter((f) => f.status === 'OPEN').length;
    const confirmedFindings = findings.filter((f) => f.status === 'CONFIRMED').length;

    return {
      totalDocs,
      processedDocs,
      pendingDocs,
      attentionDocs,
      openFindings,
      confirmedFindings,
    };
  }, [documents, findings, summary]);

  // Real date-grouped document processing trend from backend timestamps
  const trendData = useMemo(() => {
    const map = new Map<string, { date: string; uploaded: number; verified: number }>();
    for (const doc of documents) {
      const key = doc.createdAt ? doc.createdAt.slice(0, 10) : 'Unknown';
      const entry = map.get(key) ?? { date: key, uploaded: 0, verified: 0 };
      entry.uploaded += 1;
      if (doc.status === 'VERIFIED') entry.verified += 1;
      map.set(key, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14)
      .map((item) => ({ ...item, label: formatDate(item.date) }));
  }, [documents]);

  // Distribution from summary (staff) or documents (applicant)
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    if (documents.length > 0) {
      for (const d of documents) counts[d.status] = (counts[d.status] ?? 0) + 1;
    } else if (summary?.applicationsByStatus) {
      Object.assign(counts, summary.applicationsByStatus);
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({
        name: formatEnumLabel(name),
        rawKey: name,
        value,
        color: STATUS_COLORS[name] ?? '#7867FF',
      }));
  }, [documents, summary]);

  // Category or severity bar chart
  const severityData = useMemo(() => {
    const src: Record<string, number> =
      summary?.openFindingsBySeverity ??
      findings
        .filter((f) => f.status === 'OPEN')
        .reduce<Record<string, number>>((acc, f) => {
          acc[f.severity] = (acc[f.severity] ?? 0) + 1;
          return acc;
        }, {});
    return ['HIGH', 'MEDIUM', 'LOW'].map((sev) => ({
      severity: sev,
      count: src[sev] ?? 0,
      fill: sev === 'HIGH' ? '#FF5C72' : sev === 'MEDIUM' ? '#F5B041' : '#27D7C5',
    }));
  }, [findings, summary]);

  // Recent activity derived strictly from real backend entities
  const recentActivity = useMemo(() => {
    const items: { id: string; title: string; meta: string; status: string; time: string; to: string }[] = [];
    for (const d of documents.slice(0, 5)) {
      items.push({
        id: `doc-${d.id}`,
        title: formatDocType(d.type),
        meta: `${d.application.applicantName || d.application.categoryCode} · v${d.currentVersion}`,
        status: d.status,
        time: d.updatedAt || d.createdAt,
        to: `/app/analysis?applicationId=${d.applicationId}&documentId=${d.id}`,
      });
    }
    for (const f of findings.slice(0, 4)) {
      items.push({
        id: `fnd-${f.id}`,
        title: formatEnumLabel(f.category),
        meta: f.reason,
        status: f.status,
        time: f.createdAt,
        to: `/app/findings`,
      });
    }
    return items.sort((a, b) => (b.time || '').localeCompare(a.time || '')).slice(0, 7);
  }, [documents, findings]);

  const reportEntries = useMemo(() => Object.values(reports), [reports]);
  const isAdminOrAuditor = !canAccessApplications(user?.role);

  const kpis = [
    {
      label: isAdminOrAuditor ? 'Total Applications' : 'Total Documents',
      value: isAdminOrAuditor ? summary?.totalApplications ?? 0 : metrics.totalDocs,
      icon: Files,
      tone: 'text-accent-primary',
      bg: 'bg-accent-primary/12',
    },
    {
      label: isAdminOrAuditor ? 'Pending Reviews' : 'Processed Documents',
      value: isAdminOrAuditor ? summary?.pendingReviews ?? 0 : metrics.processedDocs,
      icon: CheckCircle2,
      tone: 'text-accent-secondary',
      bg: 'bg-accent-secondary/12',
    },
    {
      label: isAdminOrAuditor ? 'Manual Queue' : 'Pending Analysis',
      value: isAdminOrAuditor ? summary?.manualVerificationQueue ?? 0 : metrics.pendingDocs,
      icon: Clock,
      tone: 'text-[#A79BFF]',
      bg: 'bg-accent-primary/10',
    },
    {
      label: 'Requiring Attention',
      value: metrics.attentionDocs,
      icon: AlertTriangle,
      tone: 'text-accent-warn',
      bg: 'bg-accent-warn/12',
    },
    {
      label: 'Open Findings',
      value: metrics.openFindings,
      icon: ShieldAlert,
      tone: 'text-accent-warn',
      bg: 'bg-accent-warn/12',
    },
    {
      label: 'Confirmed Findings',
      value: metrics.confirmedFindings,
      icon: ShieldCheck,
      tone: 'text-accent-danger',
      bg: 'bg-accent-danger/12',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary sm:text-3xl">
            Verification Overview
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Live telemetry aggregated directly from the College DocVerify Spring Boot API.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={reload} disabled={loading} className="btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {user?.role === 'APPLICANT' && (
            <Link to="/app/upload" className="btn-primary text-xs">
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Document
            </Link>
          )}
        </div>
      </div>

      {error && (
        <ErrorBanner title={error.title} message={error.message} traceId={error.traceId} onRetry={reload} />
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="surface-card p-4 transition hover:border-line-strong">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-ink-muted">{kpi.label}</span>
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${kpi.bg}`}>
                  <Icon className={`h-3.5 w-3.5 ${kpi.tone}`} />
                </span>
              </div>
              {loading ? (
                <Skeleton className="mt-3 h-7 w-16" />
              ) : (
                <p className="mt-2 font-display text-2xl font-bold text-ink-primary tabular-nums">
                  <AnimatedNumber value={kpi.value} />
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Role Scope Notice for Admin/Auditor */}
      {isAdminOrAuditor && (
        <div className="rounded-2xl border border-accent-primary/25 bg-accent-primary/10 px-4 py-3 text-xs text-ink-muted">
          Signed in as <strong className="text-ink-primary">{user?.role}</strong>. Per backend RBAC,
          dashboard counts come from <code className="font-mono">GET /api/v1/dashboard/summary</code>,
          while document/application lists are restricted to{' '}
          <code className="font-mono">APPLICANT</code>, <code className="font-mono">VERIFIER</code>,
          and <code className="font-mono">ADMISSION_OFFICER</code>. Manage rules, users, and audit
          logs in Settings.
        </div>
      )}

      {/* Charts Row */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <CardSkeleton rows={5} />
          </div>
          <div className="lg:col-span-4">
            <CardSkeleton rows={5} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Trend Chart */}
          <div className="surface-card p-5 lg:col-span-8">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-ink-primary">
                  Document Processing Trend
                </h2>
                <p className="text-xs text-ink-muted">
                  Grouped by upload date from real document timestamps
                </p>
              </div>
              <Activity className="h-4 w-4 text-accent-secondary" />
            </div>
            {trendData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No processing history yet"
                description="Upload or inspect application documents to populate daily ingestion and verification trends."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="gradUploaded" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7867FF" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#7867FF" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradVerified" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#27D7C5" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#27D7C5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: '#929CB2', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: '#929CB2', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#151D2E',
                        borderColor: 'rgba(245,247,255,0.12)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#F5F7FF',
                      }}
                    />
                    <Area type="monotone" dataKey="uploaded" name="Uploaded" stroke="#7867FF" strokeWidth={2} fill="url(#gradUploaded)" />
                    <Area type="monotone" dataKey="verified" name="Verified" stroke="#27D7C5" strokeWidth={2} fill="url(#gradVerified)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Distribution Donut */}
          <div className="surface-card p-5 lg:col-span-4">
            <h2 className="font-display text-base font-semibold text-ink-primary">
              Verification Status
            </h2>
            <p className="text-xs text-ink-muted">
              {documents.length > 0 ? 'Document status distribution' : 'Application status distribution'}
            </p>
            {statusDistribution.length === 0 ? (
              <div className="mt-6">
                <EmptyState
                  icon={Files}
                  title="No records"
                  description="Status distribution appears once applications or documents exist."
                />
              </div>
            ) : (
              <>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={54}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {statusDistribution.map((entry) => (
                          <Cell key={entry.rawKey} fill={entry.color} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#151D2E',
                          borderColor: 'rgba(245,247,255,0.12)',
                          borderRadius: '12px',
                          fontSize: '12px',
                          color: '#F5F7FF',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  {statusDistribution.map((item) => (
                    <div key={item.rawKey} className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 text-ink-muted">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                        {item.name}
                      </span>
                      <span className="font-mono font-semibold text-ink-primary">{item.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Lower Row: Recent Activity + Severity + Validation Run Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Activity */}
        <div className="surface-card p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink-primary">Recent Activity</h2>
            <Link to="/app/documents" className="inline-flex items-center gap-1 text-xs text-accent-primary hover:underline">
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recentActivity.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="Quiet workspace"
              description="Uploaded documents and validation findings will appear here in real time."
            />
          ) : (
            <ul className="divide-y divide-line-subtle">
              {recentActivity.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    className="flex items-center justify-between gap-3 py-3 transition hover:opacity-85"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-primary">{item.title}</p>
                      <p className="truncate text-xs text-ink-muted">{item.meta}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={item.status} />
                      <span className="text-[10px] text-ink-subtle">{formatRelativeTime(item.time)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Open Findings by Severity */}
        <div className="surface-card p-5 lg:col-span-3">
          <h2 className="font-display text-base font-semibold text-ink-primary">
            Open Finding Severity
          </h2>
          <p className="text-xs text-ink-muted">Advisory signals awaiting review</p>
          <div className="mt-4 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="severity" tick={{ fill: '#929CB2', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#929CB2', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#151D2E',
                    borderColor: 'rgba(245,247,255,0.12)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F5F7FF',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {severityData.map((entry) => (
                    <Cell key={entry.severity} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Validation Run Progress */}
        <div className="surface-card p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-ink-primary">
              Validation Jobs
            </h2>
            <Link to="/app/reports" className="inline-flex items-center gap-1 text-xs text-accent-secondary hover:underline">
              Reports <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : reportEntries.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No validation runs"
              description="Run validation from the Analysis or Reports page to inspect rule evaluation progress."
            />
          ) : (
            <div className="space-y-3">
              {reportEntries.slice(0, 4).map((rep) => {
                const app = applications.find((a) => a.id === rep.applicationId);
                const total = Math.max(1, rep.summary.rulesEvaluated);
                const passPct = Math.round((rep.summary.passed / total) * 100);
                return (
                  <div
                    key={rep.applicationId}
                    className="rounded-xl border border-line-subtle bg-bg-secondary/55 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-ink-primary">
                        {app?.applicantName || app?.categoryName || rep.applicationId.slice(0, 8)}
                      </span>
                      <StatusBadge status={rep.status} />
                    </div>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-ink-muted/15">
                      <div
                        className="h-full rounded-full bg-accent-secondary transition-all duration-500"
                        style={{ width: `${passPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-muted">
                      <span>
                        {rep.summary.passed}/{rep.summary.rulesEvaluated} passed
                      </span>
                      <span className="font-mono">{rep.summary.findings} findings</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
