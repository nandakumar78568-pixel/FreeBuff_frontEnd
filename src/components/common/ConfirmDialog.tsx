import { useEffect, useId, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: loading ? 'none' : 'any' } as Record<string, string>)}
      onCancel={(e) => {
        if (loading) {
          e.preventDefault();
          return;
        }
        e.preventDefault();
        onCancel();
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current;
        if (!dialog || loading) return;
        pressedOutsideRef.current = isOutside(e, dialog);
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current;
        if (!dialog || loading) return;
        if (pressedOutsideRef.current && isOutside(e, dialog)) {
          onCancel();
        }
        pressedOutsideRef.current = false;
      }}
      className="surface-card m-auto w-full max-w-md bg-bg-surface p-6 text-ink-primary backdrop:bg-black/65 backdrop:backdrop-blur-sm open:animate-in"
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
          <h1 id={titleId} className="font-display text-base font-semibold text-ink-primary">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{description}</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close dialog"
          className="rounded-lg p-1 text-ink-muted transition hover:bg-white/5 hover:text-ink-primary disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-6 flex items-center justify-end gap-2.5">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="btn-secondary"
          disabled={loading}
        >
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
    </dialog>
  );
}
