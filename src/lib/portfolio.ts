import type { PortfolioState } from '../store/useStore';
import type { SeriesPoint } from '../data/market';
import { ASSET_MAP } from '../config/assets';

export interface AllocationSlice {
  assetId: string;
  label: string;
  value: number;
  pct: number;
  color: string;
}

export interface Valuation {
  cash: number;
  positionsValue: number;
  total: number;
  invested: number;
  pnl: number;
  pnlPct: number;
  allocation: AllocationSlice[];
}

export const PALETTE = ['#3d7bff', '#22c55e', '#f5a524', '#a855f7', '#06b6d4', '#ef4444', '#8b5cf6', '#14b8a6', '#f97316', '#64748b'];

export function priceOf(snapshotPrices: Record<string, number>, assetId: string): number | null {
  const v = snapshotPrices[assetId];
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null;
}

export function valuation(
  portfolio: PortfolioState,
  prices: Record<string, number>,
): Valuation {
  let positionsValue = 0;
  const slices: AllocationSlice[] = [];
  let invested = 0;
  portfolio.positions.forEach((p, i) => {
    const price = priceOf(prices, p.assetId) ?? p.avgCost;
    const value = p.qty * price;
    positionsValue += value;
    invested += p.qty * p.avgCost;
    const asset = ASSET_MAP[p.assetId];
    slices.push({
      assetId: p.assetId,
      label: asset ? `${asset.symbol} · ${asset.name}` : p.assetId,
      value,
      pct: 0,
      color: PALETTE[i % PALETTE.length],
    });
  });
  const total = portfolio.cash + positionsValue;
  slices.push({
    assetId: '__cash__',
    label: 'Liquidités',
    value: portfolio.cash,
    pct: 0,
    color: '#64748b',
  });
  const all = total > 0 ? slices.map((s) => ({ ...s, pct: (s.value / total) * 100 })) : slices;
  const pnl = total - portfolio.startCash;
  return {
    cash: portfolio.cash,
    positionsValue,
    total,
    invested,
    pnl,
    pnlPct: portfolio.startCash > 0 ? (pnl / portfolio.startCash) * 100 : 0,
    allocation: all,
  };
}

/** Reconstruit la courbe de valeur du portefeuille à partir de l’historique des transactions. */
export function performanceSeries(
  portfolio: PortfolioState,
  historyOf: (assetId: string) => SeriesPoint[],
): SeriesPoint[] {
  if (!portfolio.txs.length) {
    // Sans transaction : le portefeuille vaut toujours le capital initial.
    return [];
  }
  const sorted = [...portfolio.txs].sort((a, b) => a.ts - b.ts);
  const start = sorted[0].ts;
  const end = Date.now();
  const dayMs = 86400000;
  const points: SeriesPoint[] = [];

  const assetIds = Array.from(new Set(sorted.map((t) => t.assetId)));
  const histories = new Map(assetIds.map((id) => [id, historyOf(id)]));

  const cashAt = (ts: number) => {
    let cash = portfolio.startCash;
    for (const tx of sorted) {
      if (tx.ts > ts) break;
      cash -= tx.side === 'buy' ? tx.qty * tx.price + tx.fee : -(tx.qty * tx.price - tx.fee);
    }
    return cash;
  };
  const positionsAt = (ts: number) => {
    const map = new Map<string, { qty: number; avg: number }>();
    for (const tx of sorted) {
      if (tx.ts > ts) break;
      const cur = map.get(tx.assetId) ?? { qty: 0, avg: 0 };
      if (tx.side === 'buy') {
        cur.avg = (cur.avg * cur.qty + tx.price * tx.qty) / (cur.qty + tx.qty);
        cur.qty += tx.qty;
      } else {
        cur.qty -= tx.qty;
      }
      map.set(tx.assetId, cur);
    }
    return map;
  };

  for (let t = start; t <= end; t += dayMs) {
    const cash = cashAt(t);
    let value = cash;
    for (const [assetId, pos] of positionsAt(t)) {
      if (pos.qty <= 1e-12) continue;
      const hist = histories.get(assetId) ?? [];
      let price = pos.avg;
      for (let i = hist.length - 1; i >= 0; i--) {
        if (hist[i].t <= t) {
          price = hist[i].c;
          break;
        }
      }
      value += pos.qty * price;
    }
    points.push({ t, c: value });
  }
  if (points.length) {
    const lastCash = portfolio.cash;
    let lastValue = lastCash;
    for (const pos of portfolio.positions) {
      const hist = histories.get(pos.assetId) ?? [];
      const price = hist.length ? hist[hist.length - 1].c : pos.avgCost;
      lastValue += pos.qty * price;
    }
    points.push({ t: end, c: lastValue });
  }
  return points;
}
