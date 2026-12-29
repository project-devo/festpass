"use client";

import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variantStyles: Record<Variant, string> = {
  primary:
    "bg-accent text-accent-fg shadow-[0_6px_20px_-8px_var(--accent)] hover:bg-accent-hover active:scale-[0.98]",
  secondary:
    "border border-line-strong bg-surface text-fg hover:bg-surface-2 active:scale-[0.98]",
  ghost: "text-fg-muted hover:bg-surface-2 hover:text-fg",
  danger:
    "border border-danger/30 bg-danger-soft text-danger hover:bg-danger/20 active:scale-[0.98]",
};

// Shared by Button and by Links that should look like buttons
export function buttonClass(variant: Variant = "primary", className = "") {
  return (
    "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent " +
    `disabled:cursor-not-allowed disabled:opacity-50 ${variantStyles[variant]} ${className}`
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
};

export function Button({ variant = "primary", loading = false, disabled, className = "", children, ...props }: ButtonProps) {
  return (
    <button disabled={disabled || loading} className={buttonClass(variant, className)} {...props}>
      {loading && <Spinner className="size-4 border-current/30 border-t-current" />}
      {loading ? "Please wait..." : children}
    </button>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

export function Input({ label, error, id, className = "", ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-fg">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={
          "block w-full rounded-xl border bg-surface-2/60 px-3.5 py-2.5 text-sm text-fg outline-none transition " +
          "placeholder:text-fg-subtle focus:border-accent focus:bg-surface focus:ring-4 focus:ring-accent-soft " +
          `${error ? "border-danger" : "border-line hover:border-line-strong"} ${className}`
        }
        {...props}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

// bare = no inner padding, for cards that lay out their own sections
export function Card({ className = "", bare = false, children }: { className?: string; bare?: boolean; children: ReactNode }) {
  return (
    <div
      className={`rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] ${bare ? "" : "p-6"} ${className}`}
    >
      {children}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-xl border border-danger/35 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger">
      {children}
    </div>
  );
}

export type BadgeTone = "neutral" | "signal" | "accent" | "warn" | "danger";

// Small rounded label, e.g. "Sold out", "Confirmed", or "Almost gone"
export function Badge({ tone = "neutral", children }: { tone?: BadgeTone; children: ReactNode }) {
  const tones: Record<BadgeTone, string> = {
    neutral: "bg-surface-2 text-fg-muted ring-line-strong",
    signal: "bg-signal-soft text-signal-text ring-signal/35",
    accent: "bg-accent-soft text-accent ring-accent/35",
    warn: "bg-warn-soft text-warn ring-warn/35",
    danger: "bg-danger-soft text-danger ring-danger/35",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Spinner({ className = "size-6 border-line-strong border-t-accent" }: { className?: string }) {
  return <span className={`inline-block shrink-0 animate-spin rounded-full border-2 ${className}`} />;
}

// Page title + one line under it, with an optional button on the right
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-fg-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// Centered message for "log in first", "only organisers", empty lists and so on
export function Notice({ icon, title, text, action }: { icon?: ReactNode; title: string; text?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      {icon && (
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-line bg-surface text-fg-muted shadow-[var(--shadow-card)]">
          {icon}
        </div>
      )}
      <p className="font-display text-xl font-bold text-fg">{title}</p>
      {text && <p className="mt-1.5 text-sm text-fg-muted">{text}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

// Spinner while loading, friendly message on error, nothing otherwise
export function PageState({ loading, error }: { loading?: boolean; error?: string | null }) {
  if (error) {
    return (
      <div role="alert">
        <Notice title="Something went wrong" text={error} />
      </div>
    );
  }
  if (loading) {
    return (
      <div className="flex justify-center py-20" aria-live="polite">
        <Spinner />
        <span className="sr-only">Loading</span>
      </div>
    );
  }
  return null;
}

type ConfirmModalProps = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  tone?: "danger" | "primary";
  onConfirm: () => void;
  onClose: () => void;
};

// Accessible animated modal dialog replacing native window.confirm()
export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Keep it",
  loading = false,
  tone = "danger",
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !loading) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (!loading) onClose();
            }}
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative z-10 w-full max-w-sm rounded-3xl border border-line-strong bg-surface p-6 shadow-2xl"
          >
            <h2 id="confirm-modal-title" className="font-display text-xl font-bold text-fg">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-fg-muted">{description}</p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" disabled={loading} onClick={onClose}>
                {cancelLabel}
              </Button>
              <Button type="button" variant={tone} loading={loading} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
