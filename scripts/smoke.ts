/**
 * Test de fumée du moteur de calcul (hors navigateur).
 * Exécution : npm run smoke
 */
import { ASSETS, ASSET_MAP } from '../src/config/assets';
import { generateDemoDaily, generateDemoHourly } from '../src/data/demo';
import { analyseAsset, analyseSnapshot } from '../src/lib/scanner';
import { logReturns, runSimulation, summarize } from '../src/lib/stats';
import { valuation, performanceSeries } from '../src/lib/portfolio';
import type { AssetSnapshot } from '../src/data/market';
import type { PortfolioState } from '../src/store/useStore';

function makeSnapshot(assetId: string): AssetSnapshot {
  const asset = ASSET_MAP[assetId];
  const daily = generateDemoDaily(asset, 730);
  const hourly = generateDemoHourly(asset, 24 * 30);
  const last = daily[daily.length - 1];
  const prev = daily[daily.length - 2];
  return {
    asset,
    status: 'demo',
    quote: {
      assetId: asset.id,
      price: last.c,
      changePct24: ((last.c - prev.c) / prev.c) * 100,
      marketCap: null,
      volume24: last.v,
      high24: last.h,
      low24: last.l,
      updatedAt: Date.now(),
    },
    daily: daily.map((c) => ({ t: c.t, c: c.c, v: c.v })),
    candles: daily,
    hourly: hourly.map((c) => ({ t: c.t, c: c.c, v: c.v })),
    ohlc: true,
    updatedAt: Date.now(),
  };
}

let failures = 0;
const check = (name: string, cond: boolean, detail = '') => {
  if (!cond) {
    failures++;
    console.error(`✗ ${name} ${detail}`);
  } else {
    console.log(`✓ ${name}`);
  }
};

// 1. Générateur déterministe
const d1 = generateDemoDaily(ASSET_MAP.btc, 730);
const d2 = generateDemoDaily(ASSET_MAP.btc, 730);
check('générateur déterministe', d1.length === 730 && d1[100].c === d2[100].c);
check('prix positifs', d1.every((c) => c.c > 0 && c.h >= c.l));

// 2. Statistiques
const prices = d1.map((c) => c.c);
const s = summarize(prices, 252);
check('volatilité annualisée dans [0, 2]', s.annualizedVol > 0 && s.annualizedVol < 2, `vol=${s.annualizedVol}`);
check('max drawdown dans [0,1]', s.maxDrawdown >= 0 && s.maxDrawdown <= 1);

// 3. Scanner
const snaps = ASSETS.map((a) => makeSnapshot(a.id));
const analyses = analyseSnapshot(snaps);
check('analyse de tous les actifs', analyses.length === ASSETS.length);
check('signaux de type connu', analyses.every((a) => a.signals.every((sig) => sig.label && sig.explanation)));
check('catégories non vides', analyses.every((a) => a.categories.length > 0));
const btc = analyses.find((a) => a.assetId === 'btc')!;
check('RSI dans [0,100]', btc.rsi14 !== null && btc.rsi14 >= 0 && btc.rsi14 <= 100, `rsi=${btc.rsi14}`);

// 4. Simulation Monte Carlo
const rets = logReturns(prices);
check('rendements finis', rets.every((r) => Number.isFinite(r)));
const sim = runSimulation(
  {
    S0: prices[prices.length - 1],
    horizon: 10,
    nPaths: 4000,
    periodsPerYear: 252,
    method: 'both',
    feeRate: 0.001,
    spreadBps: 5,
    returns: rets,
    trainRatio: 0.75,
    seed: 42,
  },
  { targetGain: 1, lossThreshold: 1, amount: 10 },
);
check('probabilités dans [0,1]', [sim.pGainTarget, sim.pLoss, sim.pLossBeyond].every((p) => p >= 0 && p <= 1));
check('non insuffisant', !sim.insufficient);
check('distribution non vide', sim.distribution.length === 20);
check('VaR positive', sim.var95 >= 0);
check('backtest calculé', sim.observedHitRate === null || (sim.observedHitRate >= 0 && sim.observedHitRate <= 1));

const simShort = runSimulation(
  { S0: 100, horizon: 1, nPaths: 100, periodsPerYear: 252, method: 'gbm', feeRate: 0, spreadBps: 0, returns: [0.01], trainRatio: 0.75 },
  {},
);
check('refus si historique trop court', simShort.insufficient);

// 5. Portefeuille
const portfolio: PortfolioState = {
  cash: 9000,
  startCash: 10000,
  positions: [{ assetId: 'btc', qty: 0.1, avgCost: 50000 }],
  txs: [
    { id: '1', assetId: 'btc', side: 'buy', qty: 0.1, price: 50000, fee: 5, ts: Date.now() - 30 * 86400000 },
  ],
};
const pricesMap: Record<string, number> = { btc: 55000 };
const v = valuation(portfolio, pricesMap);
check('valorisation totale', v.total > 0, `total=${v.total}`);
const perf = performanceSeries(portfolio, (id) => (id === 'btc' ? snaps[0].daily : []));
check('série de performance non vide', perf.length > 1, `points=${perf.length}`);

if (failures) {
  console.error(`\n${failures} échec(s)`);
  process.exit(1);
}
console.log('\nTous les tests de fumée passent.');
