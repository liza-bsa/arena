/**
 * Moteur de scan des marchés.
 *
 * Les signaux sont calculés uniquement à partir des séries de prix chargées.
 * Si les données proviennent du mode démonstration, chaque signal est marqué
 * comme tel dans l’interface (les explications le mentionnent).
 */
import type { AssetSnapshot } from '../data/market';
import { atr, bollinger, macd, logReturns, mean, pivots, rsi, sma, std, summarize, volumeZ } from './stats';

export type SignalCode =
  | 'trend_up'
  | 'trend_down'
  | 'momentum_up'
  | 'momentum_down'
  | 'overbought'
  | 'oversold'
  | 'volatility_up'
  | 'volume_spike'
  | 'breakout_resistance'
  | 'breakout_support'
  | 'invalidated';

export interface Signal {
  code: SignalCode;
  label: string;
  explanation: string;
  strength: 'fort' | 'moyen' | 'faible';
}

export type RiskLevel = 'faible' | 'modere' | 'eleve' | 'tres_eleve';
export type Category = 'opportunites' | 'tendances_positives' | 'tendances_negatives' | 'forte_volatilite' | 'signaux_invalides';

export interface AssetAnalysis {
  assetId: string;
  price: number;
  change1d: number | null;
  change7d: number | null;
  change30d: number | null;
  change90d: number | null;
  change1y: number | null;
  sma20: number | null;
  sma50: number | null;
  rsi14: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHist: number | null;
  bollingerPos: number | null; // -1 bas, 0 milieu, +1 haut (normalisé)
  atr14Pct: number | null;
  volumeZ: number | null;
  supports: number[];
  resistances: number[];
  volatilityAnnual: number;
  maxDrawdown: number;
  risk: RiskLevel;
  signals: Signal[];
  categories: Category[];
}

const SIGNAL_META: Record<SignalCode, { label: string; explanation: string }> = {
  trend_up: {
    label: 'Tendance haussière',
    explanation: 'Le prix est au-dessus des moyennes mobiles 20 et 50 jours, qui s’orientent vers le haut.',
  },
  trend_down: {
    label: 'Tendance baissière',
    explanation: 'Le prix est sous les moyennes mobiles 20 et 50 jours, qui s’orientent vers le bas.',
  },
  momentum_up: {
    label: 'Momentum haussier',
    explanation: 'Le MACD est au-dessus de sa ligne de signal : la dynamique récente est orientée à la hausse.',
  },
  momentum_down: {
    label: 'Momentum baissier',
    explanation: 'Le MACD est sous sa ligne de signal : la dynamique récente est orientée à la baisse.',
  },
  overbought: {
    label: 'Surachat (RSI)',
    explanation: 'Le RSI 14 dépasse 70 : l’actif a fortement monté sur la période, une pause ou un repli est fréquent.',
  },
  oversold: {
    label: 'Survente (RSI)',
    explanation: 'Le RSI 14 passe sous 30 : l’actif a fortement baissé, un rebond technique est possible mais pas garanti.',
  },
  volatility_up: {
    label: 'Volatilité en hausse',
    explanation: 'L’ATR et la largeur des bandes de Bollinger augmentent : les mouvements récents sont plus amples.',
  },
  volume_spike: {
    label: 'Volume inhabituel',
    explanation: 'Le volume récent s’écarte fortement de sa moyenne 20 jours, ce qui peut accompagner un mouvement significatif.',
  },
  breakout_resistance: {
    label: 'Cassure de résistance',
    explanation: 'Le prix dépasse un niveau de résistance identifié sur les creux/hauts récents.',
  },
  breakout_support: {
    label: 'Cassure de support',
    explanation: 'Le prix passe sous un niveau de support identifié sur les creux/hauts récents.',
  },
  invalidated: {
    label: 'Signal invalidé',
    explanation: 'Un signal technique précédent a été contredit par l’action des prix (cassure non confirmée ou momentum inversé).',
  },
};

function pctChange(closes: number[], back: number): number | null {
  if (closes.length <= back) return null;
  const past = closes[closes.length - 1 - back];
  if (!past) return null;
  return ((closes[closes.length - 1] - past) / past) * 100;
}

function riskFromVol(vol: number, mdd: number): RiskLevel {
  if (vol > 0.6 || mdd > 0.5) return 'tres_eleve';
  if (vol > 0.35 || mdd > 0.3) return 'eleve';
  if (vol > 0.2 || mdd > 0.15) return 'modere';
  return 'faible';
}

export function analyseAsset(snap: AssetSnapshot): AssetAnalysis {
  const closes = snap.daily.map((p) => p.c);
  const highs = snap.candles.map((c) => c.h);
  const lows = snap.candles.map((c) => c.l);
  const vols = snap.candles.map((c) => c.v);
  const price = closes[closes.length - 1] ?? snap.quote?.price ?? 0;

  const s20 = sma(closes, 20);
  const s50 = sma(closes, 50);
  const rsiArr = rsi(closes, 14);
  const macdArr = macd(closes);
  const boll = bollinger(closes, 20, 2);
  const atrArr = atr(highs, lows, closes, 14);
  const volZ = volumeZ(vols, 20);
  const piv = pivots(highs, lows, 5);
  const summary = summarize(closes, 252);

  const last = <T>(arr: (T | null)[]): T | null => {
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i] !== null) return arr[i];
    return null;
  };

  const sma20 = last(s20);
  const sma50 = last(s50);
  const rsi14 = last(rsiArr);
  const macdLine = last(macdArr.macd);
  const macdSignal = last(macdArr.signal);
  const macdHist = last(macdArr.hist);
  const atrVal = last(atrArr);
  const bollU = last(boll.upper);
  const bollL = last(boll.lower);

  const signals: Signal[] = [];
  const add = (code: SignalCode, strength: Signal['strength'] = 'moyen') =>
    signals.push({ code, strength, ...SIGNAL_META[code] });

  if (sma20 && sma50 && price) {
    if (price > sma20 && sma20 > sma50) add('trend_up', 'fort');
    else if (price < sma20 && sma20 < sma50) add('trend_down', 'fort');
    else if (price > sma50) add('trend_up', 'faible');
    else add('trend_down', 'faible');
  }
  if (macdHist !== null && macdSignal !== null) {
    if (macdHist > 0 && macdLine! > macdSignal) add('momentum_up');
    else if (macdHist < 0 && macdLine! < macdSignal) add('momentum_down');
  }
  if (rsi14 !== null) {
    if (rsi14 >= 70) add('overbought', rsi14 > 78 ? 'fort' : 'moyen');
    else if (rsi14 <= 30) add('oversold', rsi14 < 22 ? 'fort' : 'moyen');
  }
  const atrPct = atrVal && price ? (atrVal / price) * 100 : null;
  const bollWidthPrev = boll.width.length > 21 ? boll.width[boll.width.length - 21] : null;
  const bollWidthNow = last(boll.width);
  if (bollWidthNow !== null && bollWidthPrev !== null && bollWidthNow > bollWidthPrev * 1.35) add('volatility_up');
  if (volZ !== null && Math.abs(volZ) > 2.2) add('volume_spike', Math.abs(volZ) > 3.5 ? 'fort' : 'moyen');
  if (piv.resistances.length && price > Math.max(...piv.resistances)) add('breakout_resistance', 'moyen');
  if (piv.supports.length && price < Math.min(...piv.supports)) add('breakout_support', 'moyen');

  // Signaux invalidés : tendance haussière mais momentum baissier marqué, ou cassure non confirmée.
  const hasTrendUp = signals.some((s) => s.code === 'trend_up');
  const hasTrendDown = signals.some((s) => s.code === 'trend_down');
  const hasMomDown = signals.some((s) => s.code === 'momentum_down');
  const hasMomUp = signals.some((s) => s.code === 'momentum_up');
  if ((hasTrendUp && hasMomDown && rsi14 !== null && rsi14 > 65) || (hasTrendDown && hasMomUp && rsi14 !== null && rsi14 < 35)) {
    add('invalidated', 'moyen');
  }

  const risk = riskFromVol(summary.annualizedVol, summary.maxDrawdown);
  const categories = new Set<Category>();
  if (hasTrendUp && !signals.some((s) => s.code === 'overbought')) categories.add('opportunites');
  if (hasTrendUp) categories.add('tendances_positives');
  if (hasTrendDown) categories.add('tendances_negatives');
  if (summary.annualizedVol > 0.55 || signals.some((s) => s.code === 'volatility_up')) categories.add('forte_volatilite');
  if (signals.some((s) => s.code === 'invalidated')) categories.add('signaux_invalides');
  if (categories.size === 0) categories.add('opportunites');

  const bollingerPos =
    bollU !== null && bollL !== null && bollU !== bollL ? ((price - bollL) / (bollU - bollL)) * 2 - 1 : null;

  return {
    assetId: snap.asset.id,
    price,
    change1d: pctChange(closes, 1),
    change7d: pctChange(closes, 7),
    change30d: pctChange(closes, 30),
    change90d: pctChange(closes, 90),
    change1y: pctChange(closes, 252),
    sma20,
    sma50,
    rsi14,
    macd: macdLine,
    macdSignal,
    macdHist,
    bollingerPos,
    atr14Pct: atrPct,
    volumeZ: volZ,
    supports: piv.supports,
    resistances: piv.resistances,
    volatilityAnnual: summary.annualizedVol,
    maxDrawdown: summary.maxDrawdown,
    risk,
    signals,
    categories: Array.from(categories),
  };
}

export function analyseSnapshot(snaps: AssetSnapshot[]): AssetAnalysis[] {
  return snaps.map(analyseAsset);
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  faible: 'Faible',
  modere: 'Modéré',
  eleve: 'Élevé',
  tres_eleve: 'Très élevé',
};

export const CATEGORY_LABEL: Record<Category, string> = {
  opportunites: 'Opportunités à surveiller',
  tendances_positives: 'Tendances positives',
  tendances_negatives: 'Tendances négatives',
  forte_volatilite: 'Forte volatilité',
  signaux_invalides: 'Signaux invalidés',
};

/** Facteur de capitalisation applicable à un rendement sur une horizon donné. */
export function periodsPerYear(granularityMs: number): number {
  return (365 * 24 * 3600 * 1000) / granularityMs;
}

export function meanDailyReturn(snap: AssetSnapshot): number {
  return mean(logReturns(snap.daily.map((p) => p.c)));
}

export function annualizedVol(snap: AssetSnapshot): number {
  return std(logReturns(snap.daily.map((p) => p.c))) * Math.sqrt(252);
}
