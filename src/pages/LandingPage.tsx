import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Fingerprint,
  Lock,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { LogoMark } from '@/components/common/LogoMark';
import { useAuth } from '@/contexts/AuthContext';
import { staggerContainer, staggerItem } from '@/animations/variants';

const DocVerifyScene = lazy(() =>
  import('@/components/landing/DocVerifyScene').then((m) => ({ default: m.DocVerifyScene })),
);

const CAPABILITIES = [
  {
    icon: ScanSearch,
    title: 'OCR & Layout Extraction',
    description:
      'Tesseract and PDF text pipelines read marksheets, certificates, and ID proofs with confidence scoring and page coordinates.',
    accent: 'text-accent-primary',
  },
  {
    icon: ShieldCheck,
    title: 'DigiLocker & HMAC QR Checks',
    description:
      'Automated API Setu DigiLocker issuance comparison, DVQR signature verification, and resilient circuit-protected fallbacks.',
    accent: 'text-accent-secondary',
  },
  {
    icon: Cpu,
    title: 'Advisory AI Anomaly Signals',
    description:
      'Tamper metadata checks, perceptual duplicate hashing, photo face checks, and signature ink verification surface advisory findings.',
    accent: 'text-accent-primary',
  },
  {
    icon: Lock,
    title: 'Zero-Trust Audit & Human Decisions',
    description:
      'Insert-only PostgreSQL audit trails, ClamAV upload scanning, and mandatory human sign-off before any application is approved or rejected.',
    accent: 'text-accent-secondary',
  },
];

const PIPELINE = [
  { step: '01', label: 'Ingest', detail: 'Applicant uploads PDF/JPG/PNG (magic-byte & ClamAV scanned)' },
  { step: '02', label: 'Analyze', detail: 'FastAPI + Celery worker extracts fields, hashes, and tamper signals' },
  { step: '03', label: 'Validate', detail: 'Versioned RuleEngine evaluates completeness, expiry & cross-matches' },
  { step: '04', label: 'Verify', detail: 'DigiLocker, QR & human reviewers disposition findings with evidence' },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const prefersReduced = useReducedMotion();

  return (
    <div className="ambient-bg min-h-screen bg-bg-primary text-ink-primary">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-line-subtle bg-bg-primary/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <LogoMark size={32} />
            <div className="flex flex-col">
              <span className="font-display text-[15px] font-bold tracking-tight text-ink-primary">
                College DocVerify
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
                Document Intelligence
              </span>
            </div>
          </Link>
          <nav className="hidden items-center gap-7 text-sm text-ink-muted md:flex">
            <a href="#platform" className="transition hover:text-ink-primary">
              Platform
            </a>
            <a href="#workflow" className="transition hover:text-ink-primary">
              Workflow
            </a>
            <Link to="/verify" className="transition hover:text-ink-primary">
              Verify Certificate
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link to="/verify" className="btn-secondary hidden text-xs sm:inline-flex">
              Public Check
            </Link>
            <Link to={isAuthenticated ? '/app/overview' : '/login'} className="btn-primary text-xs">
              {isAuthenticated ? 'Open Workspace' : 'Get Started'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl grid-cols-1 items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-8">
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="relative z-10 lg:col-span-6"
          >
            <motion.h1
              variants={staggerItem}
              className="font-display text-4xl font-bold leading-[1.06] tracking-[-0.035em] text-ink-primary sm:text-5xl xl:text-[62px]"
            >
              Trust Every Document.{' '}
              <span className="text-accent-secondary">Verify Every Detail.</span>
            </motion.h1>

            <motion.p
              variants={staggerItem}
              className="mt-6 max-w-xl text-base leading-relaxed text-ink-muted sm:text-lg"
            >
              AI-powered academic document validation, DigiLocker &amp; cryptographic QR
              authentication, and regulatory compliance workflows built directly on the College
              DocVerify Spring Boot platform.
            </motion.p>

            <motion.div variants={staggerItem} className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={isAuthenticated ? '/app/overview' : '/login'} className="btn-primary px-6 py-3">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#platform" className="btn-secondary px-6 py-3">
                Explore Platform
              </a>
            </motion.div>

            <motion.div
              variants={staggerItem}
              className="mt-10 grid grid-cols-3 gap-4 border-t border-line-subtle pt-7"
            >
              <div>
                <p className="font-display text-2xl font-bold text-ink-primary">11</p>
                <p className="mt-0.5 text-xs text-ink-muted">Document Types</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink-primary">3</p>
                <p className="mt-0.5 text-xs text-ink-muted">Verification Rails</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-ink-primary">6</p>
                <p className="mt-0.5 text-xs text-ink-muted">RBAC Security Roles</p>
              </div>
            </motion.div>
          </motion.div>

          {/* 3D Scene Canvas */}
          <div className="relative h-[420px] w-full sm:h-[500px] lg:col-span-6 lg:h-[620px]">
            <div className="pointer-events-none absolute inset-6 rounded-full bg-accent-primary/10 blur-3xl" />
            {!prefersReduced ? (
              <Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center">
                    <div className="surface-card flex items-center gap-3 px-5 py-3 text-sm text-ink-muted">
                      <Sparkles className="h-4 w-4 text-accent-primary" />
                      Initializing 3D scanner…
                    </div>
                  </div>
                }
              >
                <DocVerifyScene />
              </Suspense>
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <div className="surface-card flex flex-col items-center gap-3 p-10 text-center">
                  <FileCheck2 className="h-14 w-14 text-accent-secondary" />
                  <p className="text-sm font-medium text-ink-primary">Reduced-motion mode enabled</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="platform" className="border-t border-line-subtle py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
              Verification Architecture
            </p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-primary sm:text-4xl">
              Engineered for high-stakes admissions compliance.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              Every API workflow maps straight to your Spring Boot modular monolith and FastAPI AI
              service—no guesswork, no black-box rejections.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2">
            {CAPABILITIES.map((cap, i) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={cap.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.36, delay: i * 0.06 }}
                  className="surface-card group p-6 transition hover:border-line-strong"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-line-strong bg-bg-secondary">
                    <Icon className={`h-5 w-5 ${cap.accent}`} />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold text-ink-primary">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{cap.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section id="workflow" className="border-t border-line-subtle bg-bg-secondary/45 py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-primary">
                End-to-End Pipeline
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-primary">
                From upload to verifiable certificate.
              </h2>
            </div>
            <Link to="/verify" className="inline-flex items-center gap-2 text-sm font-medium text-accent-secondary hover:underline">
              <Fingerprint className="h-4 w-4" />
              Test Public Certificate Lookup
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {PIPELINE.map((item) => (
              <div key={item.step} className="surface-card p-5">
                <span className="font-mono text-xs font-semibold text-accent-secondary">
                  {item.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-ink-primary">
                  {item.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Footer */}
      <footer className="border-t border-line-subtle py-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <div className="flex items-center gap-3">
            <LogoMark size={28} />
            <div>
              <p className="text-sm font-semibold text-ink-primary">College DocVerify</p>
              <p className="text-xs text-ink-muted">
                Connected to Spring Boot Core API · RFC 7807 Errors · Insert-Only Audit Trail
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-accent-secondary" />
              Advisory AI only
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-accent-secondary" />
              Human final decisions
            </span>
            <Link to="/login" className="btn-primary ml-2 text-xs">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
