/**
 * InvestPilot — moteur statistique.
 *
 * Tous les calculs ci-dessous sont déterministes et documentés. Aucune
 * probabilité n'est inventée : elles proviennent soit d'un bootstrap sur les
 * rendements historiques réels, soit d'un modèle de marche aléatoire
 * (Geometric Brownian Motion) calibré sur ces mêmes rendements.
 *
 * Hypothèses du modèle (affichées à l'utilisateur dans la page Méthodologie) :
 *  - rendements logarithmiques stationnaires sur la fenêtre d'estimation ;
 *  - volatilité constante sur l'horizon (pas de clustering GARCH) ;
 *  - pas de autocorrélation significative (marché faiblement efficient) ;
 *  - les frais sont déduits du rendement à chaque étape de simulation.
 */

export interface StatsSummary {
  n: number;
  mean: number;
  std: number;
  annualizedVol: number;
  annFactor: number;
  skew: number;
  kurt: number;
  maxDrawdown: number;
  sharpe: number;
  last: number;
  first: number;
  min: number;
  max: number;
}

export function mean(xs: number[]): number {
  if (!xs.length) return 0;
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

export function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  let s = 0;
  for (const x of xs) s += (x - m) * (x - m);
  return Math.sqrt(s / (xs.length - 1));
}

export function quantile(xs: number[], q: number): number {
  if (!xs.length) return 0;
  const a = [...xs].sort((p, r) => p - r);
  const pos = (a.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (a[base + 1] !== undefined) return a[base] + rest * (a[base + 1] - a[base]);
  return a[base];
}

export function skewness(xs: number[]): number {
  const m = mean(xs);
  const s = std(xs);
  if (!s || xs.length < 3) return 0;
  let acc = 0;
  for (const x of xs) acc += Math.pow((x - m) / s, 3);
  return (acc * xs.length) / ((xs.length - 1) * (xs.length - 2));
}

export function excessKurtosis(xs: number[]): number {
  const m = mean(xs);
  const s = std(xs);
  if (!s || xs.length < 4) return 0;
  let acc = 0;
  for (const x of xs) acc += Math.pow((x - m) / s, 4);
  const n = xs.length;
  return ((acc * n * (n + 1)) / ((n - 1) * (n - 2) * (n - 3))) - (3 * (n - 1) ** 2) / ((n - 2) * (n - 3));
}

export function logReturns(prices: number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    const a = prices[i - 1];
    const b = prices[i];
    if (a > 0 && b > 0) out.push(Math.log(b / a));
  }
  return out;
}

export function maxDrawdown(prices: number[]): number {
  let peak = -Infinity;
  let mdd = 0;
  for (const p of prices) {
    if (p > peak) peak = p;
    const dd = peak > 0 ? (peak - p) / peak : 0;
    if (dd > mdd) mdd = dd;
  }
  return mdd;
}

/** Résumé statistique d'une série de prix. periodsPerYear = nombre de pas par an. */
export function summarize(prices: number[], periodsPerYear: number): StatsSummary {
  const rets = logReturns(prices);
  const m = mean(rets);
  const s = std(rets);
  const annVol = s * Math.sqrt(periodsPerYear);
  return {
    n: prices.length,
    mean: m,
    std: s,
    annualizedVol: annVol,
    annFactor: periodsPerYear,
    skew: skewness(rets),
    kurt: excessKurtosis(rets),
    maxDrawdown: maxDrawdown(prices),
    sharpe: annVol > 0 ? (m * periodsPerYear) / annVol : 0,
    last: prices[prices.length - 1] ?? 0,
    first: prices[0] ?? 0,
    min: Math.min(...prices),
    max: Math.max(...prices),
  };
}

/* ------------------------------------------------------------------ */
/* Indicateurs techniques                                              */
/* ------------------------------------------------------------------ */

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  let acc = 0;
  for (let i = 0; i < values.length; i++) {
    acc += values[i];
    if (i >= period) acc -= values[i - period];
    if (i >= period - 1) out[i] = acc / period;
  }
  return out;
}

export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  const k = 2 / (period + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i === period - 1) {
      prev = mean(values.slice(0, period));
      out[i] = prev;
    } else if (i >= period) {
      prev = values[i] * k + (prev as number) * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

export function rsi(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length < period + 1) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d >= 0) gain += d;
    else loss -= d;
  }
  let avgGain = gain / period;
  let avgLoss = loss / period;
  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    const g = d > 0 ? d : 0;
    const l = d < 0 ? -d : 0;
    avgGain = (avgGain * (period - 1) + g) / period;
    avgLoss = (avgLoss * (period - 1) + l) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export interface MacdResult {
  macd: (number | null)[];
  signal: (number | null)[];
  hist: (number | null)[];
}

export function macd(closes: number[], fast = 12, slow = 26, sig = 9): MacdResult {
  const ef = ema(closes, fast);
  const es = ema(closes, slow);
  const macdLine: (number | null)[] = closes.map((_, i) =>
    ef[i] !== null && es[i] !== null ? (ef[i] as number) - (es[i] as number) : null,
  );
  const valid = macdLine.filter((v): v is number => v !== null);
  const sigEma = ema(valid, sig);
  const offset = closes.length - valid.length;
  const signalLine: (number | null)[] = new Array(closes.length).fill(null);
  sigEma.forEach((v, i) => {
    signalLine[i + offset] = v;
  });
  const hist: (number | null)[] = closes.map((_, i) =>
    macdLine[i] !== null && signalLine[i] !== null ? (macdLine[i] as number) - (signalLine[i] as number) : null,
  );
  return { macd: macdLine, signal: signalLine, hist };
}

export interface BollingerResult {
  mid: (number | null)[];
  upper: (number | null)[];
  lower: (number | null)[];
  width: (number | null)[];
}

export function bollinger(closes: number[], period = 20, mult = 2): BollingerResult {
  const mid = sma(closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);
  const width: (number | null)[] = new Array(closes.length).fill(null);
  for (let i = period - 1; i < closes.length; i++) {
    const slice = closes.slice(i - period + 1, i + 1);
    const sd = std(slice);
    const m = mid[i] as number;
    upper[i] = m + mult * sd;
    lower[i] = m - mult * sd;
    width[i] = m !== 0 ? ((upper[i] as number) - (lower[i] as number)) / m : null;
  }
  return { mid, upper, lower, width };
}

export function atr(highs: number[], lows: number[], closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length < period + 1) return out;
  const trs: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1]),
    );
    trs.push(tr);
  }
  let acc = 0;
  for (let i = 0; i < period; i++) acc += trs[i];
  let prev = acc / period;
  out[period] = prev;
  for (let i = period; i < trs.length; i++) {
    prev = (prev * (period - 1) + trs[i]) / period;
    out[i + 1] = prev;
  }
  return out;
}

/** Z-score du volume le plus récent sur une fenêtre. */
export function volumeZ(volumes: number[], period = 20): number | null {
  if (volumes.length < period + 1) return null;
  const slice = volumes.slice(-period - 1, -1);
  const m = mean(slice);
  const s = std(slice);
  if (!s) return null;
  return (volumes[volumes.length - 1] - m) / s;
}

/** Pivots locaux (supports / résistances simplifiés). */
export function pivots(highs: number[], lows: number[], order = 5): { supports: number[]; resistances: number[] } {
  const supports: number[] = [];
  const resistances: number[] = [];
  for (let i = order; i < highs.length - order; i++) {
    let isHigh = true;
    let isLow = true;
    for (let j = i - order; j <= i + order; j++) {
      if (j === i) continue;
      if (highs[j] >= highs[i]) isHigh = false;
      if (lows[j] <= lows[i]) isLow = false;
    }
    if (isHigh) resistances.push(highs[i]);
    if (isLow) supports.push(lows[i]);
  }
  return { supports: supports.slice(-5), resistances: resistances.slice(-5) };
}

/* ------------------------------------------------------------------ */
/* Simulation Monte Carlo                                              */
/* ------------------------------------------------------------------ */

export type SimMethod = 'bootstrap' | 'gbm' | 'both';

export interface SimConfig {
  S0: number; // prix initial
  horizon: number; // horizon en unités de temps "pas"
  nPaths: number; // nombre de trajectoires
  periodsPerYear: number;
  method: SimMethod;
  feeRate: number; // frais totaux appliqués à l'entrée (ex. 0.001 = 0.1 %)
  spreadBps: number; // spread en points de base
  returns: number[]; // rendements logarithmiques historiques (calibration)
  trainRatio: number; // proportion utilisée pour la calibration
  seed?: number;
}

export interface SimResult {
  horizon: number;
  nPaths: number;
  method: SimMethod;
  insufficient: boolean;
  reason?: string;
  pGainTarget: number;
  pLoss: number;
  pLossBeyond: number;
  expectedGain: number;
  expectedLoss: number;
  medianGain: number;
  q05: number;
  q95: number;
  var95: number;
  volAnnual: number;
  volPeriod: number;
  driftAnnual: number;
  feeCost: number;
  spreadCost: number;
  dataPoints: number;
  trainPoints: number;
  testPoints: number;
  observedHitRate: number | null;
  distribution: { bin: number; count: number }[];
  pathsSample: number[][];
  confidence: 'haute' | 'moyenne' | 'faible' | 'insuffisante';
  warnings: string[];
}

/** Générateur pseudo-aléatoire déterministe (mulberry32) pour reproductibilité. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Échantillon normal via Box-Muller. */
function randn(rng: () => number): number {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface SimOptions {
  targetGain?: number; // gain visé en devise
  lossThreshold?: number; // seuil de perte au-delà duquel on mesure
  assetPrice?: number;
  amount?: number;
}

export function runSimulation(cfg: SimConfig, opts: SimOptions = {}): SimResult {
  const warnings: string[] = [];
  const rets = cfg.returns.filter((r) => Number.isFinite(r));
  if (rets.length < 30) {
    return {
      horizon: cfg.horizon,
      nPaths: cfg.nPaths,
      method: cfg.method,
      insufficient: true,
      reason: 'Historique trop court pour calibrer le modèle (minimum 30 observations).',
      pGainTarget: NaN,
      pLoss: NaN,
      pLossBeyond: NaN,
      expectedGain: NaN,
      expectedLoss: NaN,
      medianGain: NaN,
      q05: NaN,
      q95: NaN,
      var95: NaN,
      volAnnual: NaN,
      volPeriod: NaN,
      driftAnnual: NaN,
      feeCost: NaN,
      spreadCost: NaN,
      dataPoints: rets.length,
      trainPoints: 0,
      testPoints: 0,
      observedHitRate: null,
      distribution: [],
      pathsSample: [],
      confidence: 'insuffisante',
      warnings,
    };
  }

  // Segmentation train / test : la calibration ne utilise jamais la période de test.
  const trainCount = Math.max(20, Math.floor(rets.length * cfg.trainRatio));
  const train = rets.slice(0, trainCount);
  const test = rets.slice(trainCount);

  const muStep = mean(train);
  const sigmaStep = std(train);
  const ann = cfg.periodsPerYear;
  const volAnnual = sigmaStep * Math.sqrt(ann);
  const driftAnnual = muStep * ann - 0.5 * volAnnual * volAnnual;

  const feeCost = (opts.amount ?? 0) * cfg.feeRate;
  const spreadCost = (opts.amount ?? 0) * (cfg.spreadBps / 10000);

  const rng = makeRng(cfg.seed ?? 20261228);
  const H = Math.max(1, Math.round(cfg.horizon));
  const useGbm = cfg.method === 'gbm' || cfg.method === 'both';
  const useBoot = cfg.method === 'bootstrap' || cfg.method === 'both';

  const finals: number[] = [];
  const sample: number[][] = [];
  const dt = 1 / ann;

  const runPaths = (count: number, mode: 'gbm' | 'bootstrap') => {
    for (let p = 0; p < count; p++) {
      let logP = Math.log(cfg.S0);
      const path: number[] = [cfg.S0];
      for (let t = 0; t < H; t++) {
        let r: number;
        if (mode === 'gbm') {
          r = (muStep - 0.5 * sigmaStep * sigmaStep) + sigmaStep * randn(rng);
        } else {
          const idx = Math.floor(rng() * train.length);
          r = train[idx];
        }
        // déduction des frais proportionnels sur le mouvement (modèle simple)
        r -= cfg.feeRate / H + cfg.spreadBps / 10000 / H;
        logP += r;
        if (t % Math.max(1, Math.floor(H / 40)) === 0 || t === H - 1) path.push(Math.exp(logP));
      }
      finals.push(Math.exp(logP));
      if (sample.length < 60) sample.push(path);
    }
  };

  const per = cfg.method === 'both' ? Math.floor(cfg.nPaths / 2) : cfg.nPaths;
  if (useGbm) runPaths(per, 'gbm');
  if (useBoot) runPaths(cfg.method === 'both' ? cfg.nPaths - per : cfg.nPaths, 'bootstrap');

  const gains = finals.map((f) => f - cfg.S0);
  const target = opts.targetGain ?? 0;
  const lossTh = opts.lossThreshold ?? 0;

  const pGainTarget = gains.filter((g) => g >= target).length / gains.length;
  const pLoss = gains.filter((g) => g < 0).length / gains.length;
  const pLossBeyond = gains.filter((g) => -g >= lossTh && lossTh > 0).length / gains.length;

  // Backtest : taux de réussite observé sur la période de test (fenêtres glissantes).
  let observedHitRate: number | null = null;
  if (test.length >= H && target > 0) {
    let hits = 0;
    let windows = 0;
    for (let i = 0; i + H <= test.length; i++) {
      let g = 0;
      for (let t = 0; t < H; t++) g += test[i + t];
      windows++;
      if (Math.exp(g) - 1 >= target / Math.max(cfg.S0, 1e-9)) hits++;
    }
    observedHitRate = windows > 0 ? hits / windows : null;
  }

  // Histogramme de distribution des gains (20 classes).
  const min = Math.min(...gains);
  const max = Math.max(...gains);
  const bins = 20;
  const width = max - min || 1;
  const distribution = Array.from({ length: bins }, (_, i) => ({ bin: min + (i + 0.5) * (width / bins), count: 0 }));
  for (const g of gains) {
    const idx = Math.min(bins - 1, Math.floor(((g - min) / width) * bins));
    distribution[idx].count++;
  }

  let confidence: SimResult['confidence'] = 'moyenne';
  if (rets.length >= 250 && H <= ann / 12) confidence = 'haute';
  else if (rets.length < 60) confidence = 'faible';
  if (H > ann) {
    confidence = 'faible';
    warnings.push("L'horizon dépasse une année : la stationnarité des rendements est une hypothèse forte.");
  }
  if (volAnnual > 1.2) warnings.push('Volatilité annualisée très élevée : les intervalles de confiance sont larges.');
  if (Math.abs(skewness(rets)) > 1) warnings.push('Distribution des rendements asymétrique : la marche aléatoire normale sous-estime les queues.');

  return {
    horizon: H,
    nPaths: finals.length,
    method: cfg.method,
    insufficient: false,
    pGainTarget,
    pLoss,
    pLossBeyond,
    expectedGain: mean(gains),
    expectedLoss: -mean(gains.filter((g) => g < 0).length ? gains.filter((g) => g < 0) : [0]),
    medianGain: quantile(gains, 0.5),
    q05: quantile(gains, 0.05),
    q95: quantile(gains, 0.95),
    var95: -quantile(gains, 0.05),
    volAnnual,
    volPeriod: sigmaStep * Math.sqrt(H),
    driftAnnual,
    feeCost,
    spreadCost,
    dataPoints: rets.length,
    trainPoints: train.length,
    testPoints: test.length,
    observedHitRate,
    distribution,
    pathsSample: sample,
    confidence,
    warnings,
  };
}
