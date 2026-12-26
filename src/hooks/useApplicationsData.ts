import { useCallback, useEffect, useState } from 'react';
import {
  analysisApi,
  applicationsApi,
  documentsApi,
  parseApiError,
  reportingApi,
} from '@/services/api';
import type {
  ApplicationView,
  DashboardSummaryView,
  DocumentView,
  FindingView,
  Role,
  ValidationReportView,
} from '@/types/api';
import { canAccessApplications, isStaffRole } from '@/utils/format';

export interface EnrichedDocument extends DocumentView {
  application: ApplicationView;
}

export interface EnrichedFinding extends FindingView {
  application: ApplicationView;
  document?: DocumentView;
}

export interface WorkspaceDataset {
  applications: ApplicationView[];
  documents: EnrichedDocument[];
  findings: EnrichedFinding[];
  reports: Record<string, ValidationReportView>;
  summary: DashboardSummaryView | null;
  loading: boolean;
  error: { title: string; message: string; traceId?: string } | null;
  reload: () => Promise<void>;
}

/**
 * Fetches real backend state respecting Spring Boot RBAC:
 * - STAFF roles (VERIFIER, ADMISSION_OFFICER, ADMIN, AUDITOR): GET /api/v1/dashboard/summary
 * - APPLICANT, VERIFIER, ADMISSION_OFFICER: GET /api/v1/applications + per-app documents, findings & latest validation report
 */
export function useWorkspaceData(role?: Role, includeReports = false): WorkspaceDataset {
  const [applications, setApplications] = useState<ApplicationView[]>([]);
  const [documents, setDocuments] = useState<EnrichedDocument[]>([]);
  const [findings, setFindings] = useState<EnrichedFinding[]>([]);
  const [reports, setReports] = useState<Record<string, ValidationReportView>>({});
  const [summary, setSummary] = useState<DashboardSummaryView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<WorkspaceDataset['error']>(null);

  const reload = useCallback(async () => {
    if (!role) return;
    setLoading(true);
    setError(null);

    try {
      const summaryPromise = isStaffRole(role)
        ? reportingApi.dashboardSummary().catch(() => null)
        : Promise.resolve(null);

      if (!canAccessApplications(role)) {
        const sum = await summaryPromise;
        setSummary(sum);
        setApplications([]);
        setDocuments([]);
        setFindings([]);
        setReports({});
        setLoading(false);
        return;
      }

      const [sum, page] = await Promise.all([
        summaryPromise,
        applicationsApi.list({ page: 0, size: 50, sort: 'updatedAt,desc' }),
      ]);

      const apps = page.items ?? [];
      setSummary(sum);
      setApplications(apps);

      const docsAcc: EnrichedDocument[] = [];
      const docMap = new Map<string, DocumentView>();
      const findingsAcc: EnrichedFinding[] = [];
      const reportAcc: Record<string, ValidationReportView> = {};

      await Promise.all(
        apps.map(async (app) => {
          const [appDocs, appFindings, appReport] = await Promise.all([
            documentsApi.listForApplication(app.id).catch(() => [] as DocumentView[]),
            analysisApi.listFindings(app.id).catch(() => [] as FindingView[]),
            includeReports
              ? analysisApi.getValidationReport(app.id).catch(() => null)
              : Promise.resolve(null),
          ]);

          for (const d of appDocs) {
            docsAcc.push({ ...d, application: app });
            docMap.set(d.id, d);
          }

          for (const f of appFindings) {
            findingsAcc.push({
              ...f,
              application: app,
              document: f.documentId ? docMap.get(f.documentId) : undefined,
            });
          }

          if (appReport) {
            reportAcc[app.id] = appReport;
          }
        }),
      );

      // Fill any document links for findings resolved after docs loaded
      const hydratedFindings = findingsAcc.map((f) => ({
        ...f,
        document: f.document ?? (f.documentId ? docMap.get(f.documentId) : undefined),
      }));

      setDocuments(docsAcc);
      setFindings(hydratedFindings);
      setReports(reportAcc);
    } catch (err) {
      const apiErr = parseApiError(err);
      setError({ title: apiErr.title, message: apiErr.detail, traceId: apiErr.traceId });
    } finally {
      setLoading(false);
    }
  }, [role, includeReports]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { applications, documents, findings, reports, summary, loading, error, reload };
}
