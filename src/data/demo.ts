/**
 * Générateur de données de démonstration.
 *
 * IMPORTANT : les séries produites ici sont FICTIVES. Elles ne doivent jamais
 * être présentées comme des données de marché réelles. L'interface affiche un
 * bandeau permanent « MODE DÉMONSTRATION » lorsque ces données sont utilisées
 * (voir src/components/layout.tsx).
 *
 * Le générateur est déterministe (graine dérivée de l'identifiant de l'actif)
 * afin que les simulations soient reproductibles d'un chargement à l'autre.
 */
import type { Asset } from '../config/assets';

function hashSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randn(rng: () => number): number {
  const u = Math.max(rng(), 1e-12);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export interface DemoCandle {
  t: number;
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

/** Marche aléatoire géométrique quotidien sur ~2 ans. */
export function generateDemoDaily(asset: Asset, days = 730): DemoCandle[] {
  const rng = mulberry32(hashSeed(asset.id));
  const dt = 86400000;
  const start = Date.now() - days * dt;
  const volStep = asset.demoVol / Math.sqrt(252);
  const driftStep = asset.demoDrift / 252;
  const candles: DemoCandle[] = [];
  let price = asset.demoPrice * (0.7 + rng() * 0.3);
  for (let i = 0; i < days; i++) {
    const o = price;
    const drift = driftStep - 0.5 * volStep * volStep;
    const c = o * Math.exp(drift + volStep * randn(rng));
    const h = Math.max(o, c) * (1 + Math.abs(randn(rng)) * volStep * 0.6);
    const l = Math.min(o, c) * (1 - Math.abs(randn(rng)) * volStep * 0.6);
    const v = Math.round(1_000_000 * (0.5 + rng()) * (asset.klass === 'crypto' ? 2 : 1));
    candles.push({ t: start + i * dt, o, h, l, c, v });
    price = c;
  }
  return candles;
}

/** Série horaire (utilisée pour les horizons courts, le cas échéant). */
export function generateDemoHourly(asset: Asset, hours = 24 * 60): DemoCandle[] {
  const rng = mulberry32(hashSeed(asset.id + ':hourly'));
  const dt = 3600000;
  const start = Date.now() - hours * dt;
  const volStep = asset.demoVol / Math.sqrt(252 * 24);
  const driftStep = asset.demoDrift / (252 * 24);
  const out: DemoCandle[] = [];
  let price = asset.demoPrice * (0.85 + rng() * 0.15);
  for (let i = 0; i < hours; i++) {
    const o = price;
    const c = o * Math.exp(driftStep - 0.5 * volStep * volStep + volStep * randn(rng));
    const h = Math.max(o, c) * (1 + Math.abs(randn(rng)) * volStep * 0.5);
    const l = Math.min(o, c) * (1 - Math.abs(randn(rng)) * volStep * 0.5);
    out.push({ t: start + i * dt, o, h, l, c, v: Math.round(100_000 * (0.4 + rng())) });
    price = c;
  }
  return out;
}

/** Prix actuel de démonstration (déterministe, non négociable). */
export function generateDemoQuote(asset: Asset): number {
  const daily = generateDemoDaily(asset, 730);
  return daily[daily.length - 1].c;
}
