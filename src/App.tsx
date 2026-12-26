import { Suspense, lazy, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const VerifyCertificatePage = lazy(() => import('@/pages/VerifyCertificatePage'));
const OverviewPage = lazy(() => import('@/pages/OverviewPage'));
const DocumentsPage = lazy(() => import('@/pages/DocumentsPage'));
const UploadDocumentPage = lazy(() => import('@/pages/UploadDocumentPage'));
const AnalysisPage = lazy(() => import('@/pages/AnalysisPage'));
const FindingsPage = lazy(() => import('@/pages/FindingsPage'));
const ReportsPage = lazy(() => import('@/pages/ReportsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary text-ink-muted">
      <div className="flex items-center gap-3 text-sm">
        <Loader2 className="h-5 w-5 animate-spin text-accent-primary" />
        Loading College DocVerify…
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, initializing } = useAuth();
  if (initializing) return <FullScreenLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <AppShell>{children}</AppShell>;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<FullScreenLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/verify" element={<VerifyCertificatePage />} />

                  <Route
                    path="/app"
                    element={<Navigate to="/app/overview" replace />}
                  />
                  <Route
                    path="/app/overview"
                    element={
                      <ProtectedRoute>
                        <OverviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/documents"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/upload"
                    element={
                      <ProtectedRoute>
                        <UploadDocumentPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/analysis"
                    element={
                      <ProtectedRoute>
                        <AnalysisPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/findings"
                    element={
                      <ProtectedRoute>
                        <FindingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/reports"
                    element={
                      <ProtectedRoute>
                        <ReportsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/app/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
