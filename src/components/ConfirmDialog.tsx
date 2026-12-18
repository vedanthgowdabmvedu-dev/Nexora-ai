import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/80" role="dialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="max-w-md w-full surface-card rounded-2xl p-6 space-y-5">
        <div className="flex items-start gap-3">
          {destructive && <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" />}
          <div className="space-y-1">
            <h2 id="confirm-dialog-title" className="font-headline text-lg text-on-surface">
              {title}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">{description}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-high whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
              destructive ? 'bg-error text-white hover:opacity-90' : 'neon-gradient text-white'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
