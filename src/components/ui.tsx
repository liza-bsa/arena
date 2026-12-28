import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useEffect,
  useRef,
  type TextareaHTMLAttributes,
} from 'react';
import { cx } from '../lib/format';

/* ------------------------------- Button ------------------------------ */

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type BtnSize = 'sm' | 'md' | 'lg';

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: BtnSize }) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:opacity-50 disabled:pointer-events-none select-none';
  const sizes: Record<BtnSize, string> = {
    sm: 'text-xs px-3 h-8',
    md: 'text-sm px-4 h-10',
    lg: 'text-base px-5 h-12',
  };
  const variants: Record<BtnVariant, string> = {
    primary: 'bg-brand text-white hover:bg-brand-deep',
    secondary: 'bg-night-600 text-ink hover:bg-night-700 border border-line',
    ghost: 'text-ink-soft hover:text-ink hover:bg-night-700',
    outline: 'border border-line text-ink-soft hover:border-brand/50 hover:text-ink bg-transparent',
    danger: 'bg-down/15 text-down hover:bg-down/25 border border-down/30',
  };
  return (
    <button className={cx(base, sizes[size], variants[variant], className)} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}

/* -------------------------------- Card ------------------------------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx('rounded-2xl border border-line bg-night-850/80 shadow-card backdrop-blur', className)}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-3">
      <div>
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx('px-5 pb-5', className)}>{children}</div>;
}

/* -------------------------------- Badge ------------------------------ */

export type Tone = 'up' | 'down' | 'neutral' | 'brand' | 'warn';

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const tones: Record<Tone, string> = {
    up: 'bg-up/12 text-up border-up/25',
    down: 'bg-down/12 text-down border-down/25',
    neutral: 'bg-night-600/60 text-ink-soft border-line',
    brand: 'bg-brand/12 text-brand-soft border-brand/30',
    warn: 'bg-warn/12 text-warn border-warn/30',
  };
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium', tones[tone], className)}>
      {children}
    </span>
  );
}

export function Delta({ value, suffix = ' %', className }: { value: number; suffix?: string; className?: string }) {
  const tone = value > 0 ? 'text-up' : value < 0 ? 'text-down' : 'text-ink-muted';
  return (
    <span className={cx('tabular-nums', tone, className)}>
      {value > 0 ? '+' : ''}
      {value.toFixed(2)}
      {suffix}
    </span>
  );
}

/* -------------------------------- Field ------------------------------ */

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-ink-soft">{label}</span>
      {children}
      {hint && !error ? <span className="mt-1 block text-[11px] text-ink-faint">{hint}</span> : null}
      {error ? <span className="mt-1 block text-[11px] text-down">{error}</span> : null}
    </label>
  );
}

const inputBase =
  'w-full rounded-xl border border-line bg-night-800 px-3.5 h-10 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand/60 focus:ring-1 focus:ring-brand/30';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputBase, props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputBase, 'h-auto py-2.5', props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={cx(inputBase, 'appearance-none pr-8 bg-no-repeat', props.className)}>
      {props.children}
    </select>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 text-sm text-ink-soft"
      aria-pressed={checked}
    >
      <span
        className={cx(
          'relative h-5 w-9 rounded-full transition-colors',
          checked ? 'bg-brand' : 'bg-night-600 border border-line',
        )}
      >
        <span
          className={cx(
            'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </span>
      {label}
    </button>
  );
}

/* -------------------------------- Modal ------------------------------ */

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-night-950/70 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={ref}
        className={cx(
          'relative w-full rounded-t-2xl sm:rounded-2xl border border-line bg-night-850 shadow-card max-h-[90vh] overflow-y-auto animate-fade-up',
          wide ? 'max-w-3xl' : 'max-w-lg',
        )}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-ink-muted hover:bg-night-700 hover:text-ink" aria-label="Fermer">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

/* --------------------------------- Stat ------------------------------ */

export function Stat({
  label,
  value,
  delta,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  delta?: number;
  hint?: ReactNode;
  tone?: Tone;
}) {
  return (
    <div className="rounded-xl border border-line bg-night-800/70 px-4 py-3">
      <div className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums text-ink">{value}</div>
      {delta !== undefined ? <Delta value={delta} /> : null}
      {hint ? <div className="mt-1 text-[11px] text-ink-muted">{hint}</div> : null}
      {tone ? null : null}
    </div>
  );
}

/* ------------------------------ Feedback ----------------------------- */

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cx('inline-block h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand', className)}
      aria-label="Chargement"
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-lg bg-night-700/60', className)} />;
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-6 py-10 text-center">
      <div className="text-sm font-medium text-ink-soft">{title}</div>
      {hint ? <div className="max-w-sm text-xs text-ink-muted">{hint}</div> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft">{eyebrow}</div> : null}
        <h2 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h2>
        {subtitle ? <p className="mt-1 max-w-2xl text-sm text-ink-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function KeyValue({ k, v }: { k: ReactNode; v: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 text-sm">
      <span className="text-ink-muted">{k}</span>
      <span className="font-medium tabular-nums text-ink">{v}</span>
    </div>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: ReactNode; count?: number }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-line bg-night-800/60 p-1">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cx(
            'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
            active === t.id ? 'bg-night-600 text-ink' : 'text-ink-muted hover:text-ink-soft',
          )}
        >
          {t.label}
          {t.count !== undefined ? <span className="ml-1.5 text-ink-faint">{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, tone = 'brand' }: { value: number; tone?: Tone }) {
  const colors: Record<Tone, string> = {
    up: 'bg-up',
    down: 'bg-down',
    neutral: 'bg-ink-muted',
    brand: 'bg-brand',
    warn: 'bg-warn',
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-night-600">
      <div className={cx('h-full rounded-full transition-all', colors[tone])} style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}
