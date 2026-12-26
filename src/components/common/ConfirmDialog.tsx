import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { modalBackdrop, modalPanel } from '@/animations/variants';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-title"
        >
          <motion.div
            variants={modalBackdrop}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={onCancel}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            variants={modalPanel}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="surface-card relative z-10 w-full max-w-md p-6"
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                  variant === 'danger'
                    ? 'border-accent-danger/30 bg-accent-danger/12 text-accent-danger'
                    : 'border-accent-primary/30 bg-accent-primary/12 text-accent-primary'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h3 id="confirm-title" className="text-base font-semibold text-ink-primary">
                  {title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-ink-muted transition hover:bg-white/5 hover:text-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button type="button" onClick={onCancel} className="btn-secondary" disabled={loading}>
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className={
                  variant === 'danger'
                    ? 'inline-flex items-center justify-center rounded-[10px] border border-accent-danger/40 bg-accent-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-50'
                    : 'btn-primary'
                }
              >
                {loading ? 'Working...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
