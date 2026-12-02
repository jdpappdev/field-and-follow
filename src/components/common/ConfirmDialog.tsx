import React, { useState, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { AlertTriangle, AlertCircle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  confirmTextRequired?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = false,
  confirmTextRequired,
  onConfirm,
  onCancel,
}) => {
  const [typedText, setTypedText] = useState('');
  const titleId = useId();
  const messageId = useId();
  const inputId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const cancelButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTypedText('');
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    element.showModal();
    cancelButton.current?.focus({ preventScroll: true });
    return () => element.close();
  }, [isOpen]);

  if (!isOpen) return null;

  const isConfirmDisabled = Boolean(
    confirmTextRequired && typedText.trim().toUpperCase() !== confirmTextRequired.trim().toUpperCase()
  );

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={messageId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="app-dialog-panel top-[var(--app-safe-top,0px)] bottom-[var(--app-safe-bottom,0px)] m-auto max-h-[calc(100dvh-var(--app-safe-top,0px)-var(--app-safe-bottom,0px)-2rem)] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain p-5"
    >
      <div className="flex items-start gap-3.5 mb-3.5">
        <div
          className={`w-10 h-10 rounded-[14px] border flex items-center justify-center shrink-0 ${
            isDestructive
              ? 'bg-red-50 text-red-600 border-red-200'
              : 'bg-primary/10 text-primary border-primary/20'
          }`}
        >
          {isDestructive ? (
            <AlertTriangle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={titleId} className="text-lg font-bold text-ink leading-snug">
            {title}
          </h3>
          <p id={messageId} className="mt-1 text-sm text-muted leading-relaxed whitespace-pre-line">
            {message}
          </p>
        </div>
      </div>

      {confirmTextRequired && (
        <div className="mt-3.5 pt-3 border-t border-outline">
          <label htmlFor={inputId} className="block text-xs font-semibold text-ink mb-1.5">
            Type <span className="font-mono text-red-600 font-bold">{confirmTextRequired}</span> to confirm:
          </label>
          <input
            id={inputId}
            type="text"
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder={`Type ${confirmTextRequired}`}
            className="w-full h-11 px-3 text-sm text-ink bg-surface border border-outline rounded-[14px] font-mono focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
          />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-outline pt-3">
        <button
          type="button"
          ref={cancelButton}
          onClick={onCancel}
          className="min-h-11 rounded-[14px] border border-outline bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          disabled={isConfirmDisabled}
          onClick={onConfirm}
          className={`min-h-11 rounded-[14px] px-5 py-2 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 ${
            isDestructive
              ? 'bg-red-700 hover:bg-red-800'
              : 'bg-primary hover:bg-primary-hover'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
};
