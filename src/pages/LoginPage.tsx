import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Mail,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { authApi, parseApiError } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { LogoMark } from '@/components/common/LogoMark';

type AuthMode = 'applicant' | 'staff' | 'totp-setup';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginApplicant, loginStaff } = useAuth();
  const { success, error: toastError } = useToast();

  const [mode, setMode] = useState<AuthMode>('staff');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Applicant OTP state
  const [identifier, setIdentifier] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  // Staff password + TOTP state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totp, setTotp] = useState('');

  // Staff TOTP setup state
  const [setupSecret, setSetupSecret] = useState<string | null>(null);
  const [setupUri, setSetupUri] = useState<string | null>(null);
  const [confirmCode, setConfirmCode] = useState('');

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!identifier.trim()) {
      setFormError('Enter your email address or mobile number.');
      return;
    }
    setLoading(true);
    try {
      await authApi.requestOtp(identifier.trim());
      setOtpSent(true);
      success('Verification code requested', 'Check your email/SMS (or API dev log) for the 6-digit OTP.');
    } catch (err) {
      setFormError(parseApiError(err).detail);
    } finally {
      setLoading(false);
    }
  };

  const handleApplicantLogin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!identifier.trim() || !otp.trim()) {
      setFormError('Enter both your contact identifier and OTP code.');
      return;
    }
    setLoading(true);
    try {
      const user = await loginApplicant(identifier, otp);
      success(`Welcome, ${user.name}`, `Signed in as ${user.role}`);
      navigate('/app/overview');
    } catch (err) {
      const apiErr = parseApiError(err);
      setFormError(apiErr.detail);
      toastError('Sign-in failed', apiErr.detail);
    } finally {
      setLoading(false);
    }
  };

  const handleStaffLogin = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password || !totp.trim()) {
      setFormError('Email, password, and 6-digit authenticator code are required.');
      return;
    }
    setLoading(true);
    try {
      const user = await loginStaff(email, password, totp);
      success(`Welcome back, ${user.name}`, `Role: ${user.role}`);
      navigate('/app/overview');
    } catch (err) {
      const apiErr = parseApiError(err);
      setFormError(apiErr.detail);
      toastError('Authentication failed', apiErr.detail);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTotpSetup = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!email.trim() || !password) {
      setFormError('Enter your staff email and password to begin authenticator setup.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.startTotpSetup(email.trim(), password);
      setSetupSecret(res.secret);
      setSetupUri(res.otpauthUri);
      success('Authenticator secret generated', 'Add it to your authenticator app and confirm with the 6-digit code.');
    } catch (err) {
      setFormError(parseApiError(err).detail);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmTotp = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!confirmCode.trim()) {
      setFormError('Enter the 6-digit code from your authenticator app.');
      return;
    }
    setLoading(true);
    try {
      await authApi.confirmTotpSetup(email.trim(), password, confirmCode.trim());
      success('Authenticator enabled', 'You can now sign in with your password and TOTP code.');
      setMode('staff');
      setTotp('');
      setSetupSecret(null);
      setSetupUri(null);
      setConfirmCode('');
    } catch (err) {
      setFormError(parseApiError(err).detail);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ambient-bg flex min-h-screen flex-col items-center justify-center bg-bg-primary px-4 py-12">
      <div className="mb-8 flex w-full max-w-md items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-xs text-ink-muted hover:text-ink-primary">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to home
        </Link>
        <Link to="/verify" className="text-xs font-medium text-accent-secondary hover:underline">
          Verify a certificate
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="surface-card w-full max-w-md p-7 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <LogoMark size={38} />
          <div>
            <h1 className="font-display text-xl font-bold text-ink-primary">Sign in to DocVerify</h1>
            <p className="text-xs text-ink-muted">Spring Boot JWT &amp; HttpOnly session rotation</p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="mt-6 grid grid-cols-3 gap-1 rounded-xl border border-line-subtle bg-bg-secondary p-1">
          {[
            { id: 'staff' as AuthMode, label: 'Staff', icon: ShieldCheck },
            { id: 'applicant' as AuthMode, label: 'Applicant', icon: UserCheck },
            { id: 'totp-setup' as AuthMode, label: 'Setup 2FA', icon: KeyRound },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setFormError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition ${
                  active
                    ? 'bg-bg-surface text-ink-primary shadow-sm'
                    : 'text-ink-muted hover:text-ink-primary'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {formError && (
          <div className="mt-4 rounded-xl border border-accent-danger/30 bg-accent-danger/10 px-3.5 py-2.5 text-xs text-accent-danger">
            {formError}
          </div>
        )}

        {mode === 'staff' && (
          <form onSubmit={handleStaffLogin} className="mt-5 space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Institutional Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  id="staff-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="verifier@college.test"
                  className="input-field pl-9"
                  autoComplete="email"
                />
              </div>
            </div>
            <div>
              <label htmlFor="staff-password" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="input-field"
                autoComplete="current-password"
              />
            </div>
            <div>
              <label htmlFor="staff-totp" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Authenticator Code (TOTP)
              </label>
              <input
                id="staff-totp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totp}
                onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="input-field font-mono tracking-[0.25em]"
              />
              <p className="mt-1.5 text-[11px] text-ink-subtle">
                First time signing in as staff? Switch to <span className="text-ink-muted">Setup 2FA</span>.
              </p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Signing in…' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {mode === 'applicant' && (
          <form
            onSubmit={otpSent ? handleApplicantLogin : handleRequestOtp}
            className="mt-5 space-y-4"
          >
            <div>
              <label htmlFor="app-id" className="mb-1.5 block text-xs font-medium text-ink-muted">
                Email or Mobile Number
              </label>
              <div className="relative">
                <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                <input
                  id="app-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="asha@example.com or +919876543210"
                  className="input-field pl-9"
                />
              </div>
            </div>

            {otpSent && (
              <div>
                <label htmlFor="app-otp" className="mb-1.5 block text-xs font-medium text-ink-muted">
                  One-Time Passcode (OTP)
                </label>
                <input
                  id="app-otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="input-field font-mono tracking-[0.25em]"
                />
                <button
                  type="button"
                  onClick={() => setOtpSent(false)}
                  className="mt-2 text-xs text-accent-primary hover:underline"
                >
                  Change contact or resend code
                </button>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Processing…' : otpSent ? 'Verify & Sign In' : 'Request OTP'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {mode === 'totp-setup' && (
          <div className="mt-5 space-y-4">
            {!setupSecret ? (
              <form onSubmit={handleStartTotpSetup} className="space-y-4">
                <p className="text-xs leading-relaxed text-ink-muted">
                  Staff accounts require TOTP authenticator enrollment before signing in (enforced by
                  `docverify.security.require-staff-totp`).
                </p>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="verifier@college.test"
                  className="input-field"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Staff password"
                  className="input-field"
                />
                <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                  {loading ? 'Generating secret…' : 'Generate Authenticator Secret'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmTotp} className="space-y-4">
                <div className="rounded-xl border border-accent-secondary/30 bg-accent-secondary/10 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-accent-secondary">
                    Manual Secret Key
                  </p>
                  <p className="mt-1 break-all font-mono text-sm font-semibold text-ink-primary">
                    {setupSecret}
                  </p>
                  {setupUri && (
                    <p className="mt-2 break-all font-mono text-[10px] text-ink-muted">{setupUri}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="totp-confirm" className="mb-1.5 block text-xs font-medium text-ink-muted">
                    Confirm 6-Digit Code
                  </label>
                  <input
                    id="totp-confirm"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={confirmCode}
                    onChange={(e) => setConfirmCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="input-field font-mono tracking-[0.25em]"
                  />
                </div>
                <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
                  {loading ? 'Confirming…' : 'Activate Authenticator'}
                </button>
              </form>
            )}
          </div>
        )}
      </motion.div>

      <p className="mt-6 max-w-md text-center text-[11px] leading-relaxed text-ink-subtle">
        Seeded dev staff accounts: <code className="font-mono text-ink-muted">admin@</code>,{' '}
        <code className="font-mono text-ink-muted">verifier@</code>,{' '}
        <code className="font-mono text-ink-muted">officer@</code>,{' '}
        <code className="font-mono text-ink-muted">auditor@college.test</code> (password from{' '}
        <code className="font-mono text-ink-muted">SEED_PASSWORD</code> in <code className="font-mono text-ink-muted">infra/.env</code>).
      </p>
    </div>
  );
}
