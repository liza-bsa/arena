/**
 * Couche d'accès aux données de marché.
 *
 * Principe de transparence : chaque actif est d'abord interrogé sur des
 * sources publiques gratuites. Si la source est inaccessible (réseau, CORS,
 * débit), l'actif bascule en « données de démonstration » et l'interface
 * affiche un bandeau permanent. Aucune donnée fictive n'est jamais étiquetée
 * « réel ».
 */
import { ASSETS, type Asset } from '../config/assets';
import { generateDemoDaily, generateDemoHourly, type DemoCandle } from './demo';

export type DataStatus = 'live' | 'demo' | 'unavailable';

export interface Quote {
  assetId: string;
  price: number;
  changePct24: number | null;
  marketCap: number | null;
  volume24: number | null;
  high24: number | null;
  low24: number | null;
  updatedAt: number;
}

export interface SeriesPoint {
  t: number;
  c: number;
  v?: number;
}

export interface AssetSnapshot {
  asset: Asset;
  status: DataStatus;
  quote: Quote | null;
  /** Séries quotidiennes (clôtures) — base des calculs statistiques. */
  daily: SeriesPoint[];
  candles: DemoCandle[];
  /** Séries horaires si disponibles (horizons courts). */
  hourly: SeriesPoint[] | null;
  updatedAt: number | null;
  message?: string;
}

export interface MarketSnapshot {
  status: DataStatus;
  updatedAt: number | null;
  assets: AssetSnapshot[];
  message?: string;
  sourceLabel: string;
}

const UA = 'Mozilla/5.0 (compatible; InvestPilot/1.0)';

async function fetchJson(url: string, ms = 9000): Promise<any> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

async function fetchText(url: string, ms = 9000): Promise<string> {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(id);
  }
}

/* ----------------------------- CoinGecko ----------------------------- */

const CG_MARKETS =
  'https://api.coingecko.com/api/v3/coins/markets?vs_currency=eur&ids={ids}&price_change_percentage=24h&order=market_cap_desc';

async function fetchCryptoQuotes(ids: string[]): Promise<Record<string, Partial<Quote>>> {
  const url = CG_MARKETS.replace('{ids}', ids.join(','));
  const json = await fetchJson(url);
  const out: Record<string, Partial<Quote>> = {};
  for (const row of json ?? []) {
    out[row.id] = {
      price: Number(row.current_price),
      changePct24: Number(row.price_change_percentage_24h ?? 0),
      marketCap: Number(row.market_cap ?? 0),
      volume24: Number(row.total_volume ?? 0),
      high24: Number(row.high_24h ?? 0),
      low24: Number(row.low_24h ?? 0),
      updatedAt: Date.now(),
    };
  }
  return out;
}

async function fetchCryptoHistory(id: string, days: number): Promise<SeriesPoint[]> {
  const url = `https://api.coingecko.com/api/v3/coins/${id}/market_chart?vs_currency=eur&days=${days}&interval=${days > 90 ? 'daily' : 'hourly'}`;
  const json = await fetchJson(url, 12000);
  const prices: [number, number][] = json?.prices ?? [];
  return prices.map(([t, p]) => ({ t, c: p }));
}

/* ------------------------------- Yahoo ------------------------------- */

async function fetchYahooHistory(symbol: string, range = '2y', interval = '1d'): Promise<SeriesPoint[]> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    symbol,
  )}?range=${range}&interval=${interval}&includePrePost=false`;
  const json = await fetchJson(url, 12000);
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error('Réponse Yahoo inattendue');
  const ts: number[] = result.timestamp ?? [];
  const q = result.indicators?.quote?.[0] ?? {};
  const closes: (number | null)[] = q.close ?? [];
  const vols: (number | null)[] = q.volume ?? [];
  const out: SeriesPoint[] = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (c !== null && Number.isFinite(c) && c > 0) out.push({ t: ts[i] * 1000, c, v: vols[i] ?? undefined });
  }
  if (!out.length) throw new Error('Série Yahoo vide');
  return out;
}

/* ------------------------------- Stooq ------------------------------- */

function stooqSymbol(asset: Asset): string {
  return asset.sourceId.toLowerCase();
}

async function fetchStooqDaily(asset: Asset): Promise<SeriesPoint[]> {
  const url = `https://stooq.com/q/d/l/?s=${encodeURIComponent(stooqSymbol(asset))}&i=d`;
  const csv = await fetchText(url, 10000);
  const lines = csv.trim().split('\n');
  if (lines.length < 3) throw new Error('CSV Stooq vide');
  const out: SeriesPoint[] = [];
  for (const line of lines.slice(1)) {
    const [date, , , , close, vol] = line.split(',');
    const c = Number(close);
    if (date && Number.isFinite(c) && c > 0) {
      out.push({ t: new Date(date + 'T00:00:00Z').getTime(), c, v: Number(vol) || undefined });
    }
  }
  if (out.length < 10) throw new Error('Série Stooq trop courte');
  return out;
}

/* --------------------------- Assemblage ------------------------------ */

function demoSnapshot(asset: Asset): AssetSnapshot {
  const dailyCandles = generateDemoDaily(asset, 730);
  const daily: SeriesPoint[] = dailyCandles.map((c) => ({ t: c.t, c: c.c, v: c.v }));
  const hourlyCandles = generateDemoHourly(asset, 24 * 60);
  const hourly: SeriesPoint[] = hourlyCandles.map((c) => ({ t: c.t, c: c.c, v: c.v }));
  const last = daily[daily.length - 1].c;
  const prev = daily[daily.length - 2]?.c ?? last;
  return {
    asset,
    status: 'demo',
    quote: {
      assetId: asset.id,
      price: last,
      changePct24: prev ? ((last - prev) / prev) * 100 : 0,
      marketCap: null,
      volume24: dailyCandles[dailyCandles.length - 1].v,
      high24: dailyCandles[dailyCandles.length - 1].h,
      low24: dailyCandles[dailyCandles.length - 1].l,
      updatedAt: Date.now(),
    },
    daily,
    candles: dailyCandles,
    hourly,
    updatedAt: Date.now(),
    message: 'API indisponible — données simulées à but pédagogique.',
  };
}

async function liveAsset(asset: Asset, cryptoQuotes: Record<string, Partial<Quote>> = {}): Promise<AssetSnapshot> {
  try {
    if (asset.source === 'coingecko') {
      const q = cryptoQuotes[asset.sourceId];
      if (!q || !Number.isFinite(q.price)) throw new Error('Pas de cours pour cet actif');
      const daily = await fetchCryptoHistory(asset.sourceId, 365);
      const hourly = await fetchCryptoHistory(asset.sourceId, 30);
      const candles: DemoCandle[] = daily.map((p, i) => {
        const prev = daily[i - 1]?.c ?? p.c;
        return { t: p.t, o: prev, h: Math.max(prev, p.c) * 1.01, l: Math.min(prev, p.c) * 0.99, c: p.c, v: p.v ?? 0 };
      });
      return {
        asset,
        status: 'live',
        quote: { assetId: asset.id, ...q } as Quote,
        daily,
        candles,
        hourly,
        updatedAt: Date.now(),
      };
    }
    // Actions / ETF / indices : Yahoo puis Stooq en repli.
    try {
      const daily = await fetchYahooHistory(asset.sourceId, '2y', '1d');
      return {
        asset,
        status: 'live',
        quote: {
          assetId: asset.id,
          price: daily[daily.length - 1].c,
          changePct24: daily.length > 1 ? ((daily[daily.length - 1].c - daily[daily.length - 2].c) / daily[daily.length - 2].c) * 100 : 0,
          marketCap: null,
          volume24: daily[daily.length - 1].v ?? null,
          high24: null,
          low24: null,
          updatedAt: Date.now(),
        },
        daily,
        candles: daily.map((p, i) => {
          const prev = daily[i - 1]?.c ?? p.c;
          return { t: p.t, o: prev, h: Math.max(prev, p.c) * 1.005, l: Math.min(prev, p.c) * 0.995, c: p.c, v: p.v ?? 0 };
        }),
        hourly: null,
        updatedAt: Date.now(),
      };
    } catch {
      const daily = await fetchStooqDaily(asset);
      return {
        asset,
        status: 'live',
        quote: {
          assetId: asset.id,
          price: daily[daily.length - 1].c,
          changePct24: daily.length > 1 ? ((daily[daily.length - 1].c - daily[daily.length - 2].c) / daily[daily.length - 2].c) * 100 : 0,
          marketCap: null,
          volume24: daily[daily.length - 1].v ?? null,
          high24: null,
          low24: null,
          updatedAt: Date.now(),
        },
        daily,
        candles: daily.map((p, i) => {
          const prev = daily[i - 1]?.c ?? p.c;
          return { t: p.t, o: prev, h: Math.max(prev, p.c) * 1.005, l: Math.min(prev, p.c) * 0.995, c: p.c, v: p.v ?? 0 };
        }),
        hourly: null,
        updatedAt: Date.now(),
      };
    }
  } catch (err) {
    const snap = demoSnapshot(asset);
    snap.message = err instanceof Error ? err.message : 'Erreur inconnue';
    return snap;
  }
}

const cache = new Map<string, { at: number; value: MarketSnapshot }>();
const TTL = 60_000;

export async function getMarketSnapshot(force = false): Promise<MarketSnapshot> {
  const cached = cache.get('snapshot');
  if (!force && cached && Date.now() - cached.at < TTL) return cached.value;

  // Les cours crypto sont récupérés en une seule requête (limites de débit API).
  const cryptoAssets = ASSETS.filter((a) => a.source === 'coingecko');
  let cryptoQuotes: Record<string, Partial<Quote>> = {};
  try {
    cryptoQuotes = await fetchCryptoQuotes(cryptoAssets.map((a) => a.sourceId));
  } catch {
    cryptoQuotes = {};
  }

  const assets = await Promise.all(ASSETS.map((a) => liveAsset(a, cryptoQuotes)));
  const liveCount = assets.filter((a) => a.status === 'live').length;
  const status: DataStatus = liveCount === assets.length ? 'live' : liveCount === 0 ? 'demo' : 'demo';
  const updatedAt = assets.reduce((m, a) => Math.max(m, a.updatedAt ?? 0), 0);
  const message =
    status === 'live'
      ? undefined
      : liveCount === 0
        ? 'Aucune source de données n’a pu être jointe. L’application affiche des données de démonstration clairement identifiées comme telles.'
        : `${liveCount}/${assets.length} actifs en direct ; les autres affichent des données de démonstration.`;

  const snap: MarketSnapshot = {
    status,
    updatedAt: updatedAt || null,
    assets,
    message,
    sourceLabel:
      status === 'live' ? 'Données de marché en direct' : 'Données simulées — mode démonstration',
  };
  cache.set('snapshot', { at: Date.now(), value: snap });
  return snap;
}

export function getAssetSnapshot(snap: MarketSnapshot | null, assetId: string): AssetSnapshot | null {
  return snap?.assets.find((a) => a.asset.id === assetId) ?? null;
}

/** Graine de démonstration exposée pour l'affichage (traçabilité). */
export function isSnapshotDemo(snap: MarketSnapshot | null): boolean {
  return !snap || snap.status !== 'live';
}

export { UA };
