import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Fingerprint, Search, ShieldX } from 'lucide-react';
import { parseApiError, reportingApi } from '@/services/api';
import type { PublicCertificateView } from '@/types/api';
import { LogoMark } from '@/components/common/LogoMark';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDateTime } from '@/utils/format';

export default function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicCertificateView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await reportingApi.verifyPublicCertificate(code);
      setResult(data);
    } catch (err) {
      setError(parseApiError(err).detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-bg min-h-screen bg-bg-primary px-4 py-10 text-ink-primary">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs text-ink-muted hover:text-ink-primary">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to DocVerify
          </Link>
          <Link to="/login" className="btn-secondary text-xs">
            Portal Sign In
          </Link>
        </div>

        <div className="surface-card p-7 sm:p-9">
          <div className="flex items-center gap-3">
            <LogoMark size={38} />
            <div>
              <h1 className="font-display text-2xl font-bold text-ink-primary">
                Public Certificate Verification
              </h1>
              <p className="text-xs text-ink-muted">
                Queries <code className="font-mono">GET /api/v1/public/certificates/&#123;code&#125;</code>
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Fingerprint className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="DVC-0123456789ABCDEF"
                className="input-field pl-9 font-mono"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary shrink-0">
              <Search className="h-4 w-4" />
              {loading ? 'Checking…' : 'Verify Code'}
            </button>
          </form>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex items-start gap-3 rounded-2xl border border-accent-danger/30 bg-accent-danger/10 p-4"
            >
              <ShieldX className="mt-0.5 h-5 w-5 shrink-0 text-accent-danger" />
              <div>
                <p className="text-sm font-semibold text-ink-primary">Certificate not verified</p>
                <p className="mt-0.5 text-xs text-ink-muted">{error}</p>
              </div>
            </motion.div>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 rounded-2xl border border-accent-secondary/35 bg-accent-secondary/8 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-accent-secondary" />
                  <div>
                    <p className="text-sm font-semibold text-ink-primary">Authentic Certificate</p>
                    <p className="font-mono text-xs text-accent-secondary">{result.code}</p>
                  </div>
                </div>
                <StatusBadge status={result.status} />
              </div>

              <dl className="mt-5 grid grid-cols-1 gap-4 border-t border-line-subtle pt-4 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Holder (Masked)</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-primary">{result.holderName}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Category</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-primary">{result.categoryCode}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Admission Year</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-primary">{result.admissionYear}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-wider text-ink-subtle">Issued At</dt>
                  <dd className="mt-0.5 text-sm font-medium text-ink-primary">
                    {formatDateTime(result.issuedAt)}
                  </dd>
                </div>
              </dl>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
