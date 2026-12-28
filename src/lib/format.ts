/** Helpers de formatage (EUR par défaut). */

export const fmtEUR = (v: number, opts: Intl.NumberFormatOptions = {}) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
    ...opts,
  }).format(Number.isFinite(v) ? v : 0);

export const fmtNum = (v: number, digits = 2) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(
    Number.isFinite(v) ? v : 0,
  );

export const fmtCompact = (v: number) => {
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  if (abs >= 1e12) return `${(v / 1e12).toFixed(2)} T€`;
  if (abs >= 1e9) return `${(v / 1e9).toFixed(2)} Md€`;
  if (abs >= 1e6) return `${(v / 1e6).toFixed(2)} M€`;
  if (abs >= 1e3) return `${(v / 1e3).toFixed(1)} k€`;
  return fmtEUR(v);
};

export const fmtPct = (v: number, digits = 2, signed = false) => {
  if (!Number.isFinite(v)) return '—';
  const s = new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    signDisplay: signed ? 'exceptZero' : 'never',
  }).format(v);
  return `${s} %`;
};

export const fmtPctRaw = (v: number, digits = 2) =>
  `${(Number.isFinite(v) ? v * 100 : 0).toFixed(digits)} %`;

export const fmtPrice = (v: number, minDigits = 2) => {
  if (!Number.isFinite(v)) return '—';
  const digits = v >= 1000 ? 2 : v >= 1 ? 2 : v >= 0.01 ? 4 : 6;
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: minDigits, maximumFractionDigits: digits }).format(v);
};

export const fmtDate = (ts: number) =>
  new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(ts));

export const fmtDateTime = (ts: number) =>
  new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));

export const fmtTime = (ts: number) =>
  new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(new Date(ts));

export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 0) return "à l'instant";
  const m = Math.floor(diff / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `il y a ${d} j`;
  return fmtDate(ts);
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** Couleur sémantique d'une variation. */
export const toneOf = (v: number) => (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');
