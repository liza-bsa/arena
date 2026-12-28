import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP } from '../config/assets';
import { fmtDateTime, fmtEUR, fmtNum, fmtPct, fmtPrice, cx } from '../lib/format';
import { performanceSeries, valuation } from '../lib/portfolio';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, KeyValue, Skeleton } from '../components/ui';
import { Icon } from '../components/Icon';
import { DonutChart, PriceChart } from '../components/charts';
import { usePortfolio, useStore } from '../store/useStore';

const FEE_RATE = 0.001;

export function PortfolioPage() {
  const navigate = useNavigate();
  const { snapshot, loading } = useMarket();
  const user = useStore((s) => s.user);
  const portfolio = usePortfolio();
  const resetPortfolio = useStore((s) => s.resetPortfolio);
  const buy = useStore((s) => s.buy);
  const sell = useStore((s) => s.sell);
  const [trade, setTrade] = useState<null | { assetId: string; side: 'buy' | 'sell' }>(null);
  const [qty, setQty] = useState('1');
  const [price, setPrice] = useState('');

  const prices = useMemo(() => {
    const map: Record<string, number> = {};
    snapshot?.assets.forEach((a) => {
      const q = a.quote?.price;
      if (q) map[a.asset.id] = q;
    });
    return map;
  }, [snapshot]);

  const v = useMemo(() => valuation(portfolio, prices), [portfolio, prices]);
  const perf = useMemo(
    () =>
      performanceSeries(portfolio, (id) => snapshot?.assets.find((a) => a.asset.id === id)?.daily ?? []),
    [portfolio, snapshot],
  );

  const benchmark = useMemo(() => {
    const spx = snapshot?.assets.find((a) => a.asset.id === 'spx');
    if (!spx || !portfolio.txs.length) return null;
    const start = portfolio.txs.reduce((m, t) => Math.min(m, t.ts), Date.now());
    const series = spx.daily.filter((p) => p.t >= start);
    if (series.length < 2) return null;
    const base = series[0].c;
    const first = portfolio.startCash;
    const lastValue = first * (series[series.length - 1].c / base);
    return { ret: ((lastValue - first) / first) * 100, name: 'S&P 500' };
  }, [snapshot, portfolio]);

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-ink">Portefeuille virtuel</h1>
        <EmptyState
          title="Connectez-vous pour utiliser le portefeuille virtuel"
          hint="Chaque utilisateur dispose de son propre portefeuille fictif (10 000 €), de son historique et de ses positions. Aucun argent réel n'est manipulé."
          action={<Button onClick={() => navigate('/inscription')}>Créer un compte gratuit</Button>}
        />
      </div>
    );
  }

  const candles = perf.map((p) => ({ t: p.t, o: p.c, h: p.c, l: p.c, c: p.c, v: 0 }));
  const tradeAsset = trade ? ASSET_MAP[trade.assetId] : null;
  const tradePrice = price ? Number(price) : trade ? prices[trade.assetId] ?? 0 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Portefeuille virtuel</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Capital fictif de {fmtEUR(portfolio.startCash)} — strictement séparé de tout service financier réel.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/marches')}>Marchés</Button>
          <Button variant="ghost" size="sm" onClick={resetPortfolio}>
            <Icon name="refresh" width={14} height={14} /> Réinitialiser
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-night-800/70 p-4">
          <div className="text-[11px] uppercase tracking-wide text-ink-faint">Valeur totale</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{fmtEUR(v.total)}</div>
        </div>
        <div className="rounded-xl border border-line bg-night-800/70 p-4">
          <div className="text-[11px] uppercase tracking-wide text-ink-faint">Liquidités</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{fmtEUR(v.cash)}</div>
        </div>
        <div className="rounded-xl border border-line bg-night-800/70 p-4">
          <div className="text-[11px] uppercase tracking-wide text-ink-faint">Plus/moins-value</div>
          <div className={cx('mt-1 text-2xl font-semibold tabular-nums', v.pnl >= 0 ? 'text-up' : 'text-down')}>
            {v.pnl >= 0 ? '+' : ''}{fmtEUR(v.pnl)}
          </div>
          <div className={cx('text-xs tabular-nums', v.pnl >= 0 ? 'text-up' : 'text-down')}>{fmtPct(v.pnlPct, 2, true)}</div>
        </div>
        <div className="rounded-xl border border-line bg-night-800/70 p-4">
          <div className="text-[11px] uppercase tracking-wide text-ink-faint">Transactions</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{portfolio.txs.length}</div>
          <div className="text-xs text-ink-faint">depuis la création</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Évolution de la valeur"
            subtitle={perf.length ? 'Reconstituée à partir des transactions et des cours historiques.' : undefined}
            action={benchmark ? <Badge tone={benchmark.ret >= v.pnlPct ? 'neutral' : 'up'}>S&P 500 : {fmtPct(benchmark.ret, 1, true)}</Badge> : undefined}
          />
          <CardBody>
            {loading ? <Skeleton className="h-[280px] w-full" /> : candles.length > 1 ? (
              <PriceChart candles={candles} height={280} />
            ) : (
              <EmptyState
                title="Pas encore d'historique"
                hint="Effectuez un premier achat virtuel depuis la page Marchés pour reconstituer la courbe de valeur."
              />
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Répartition" subtitle="Valeur de marché par actif." />
          <CardBody>
            {v.allocation.some((s) => s.value > 0.005) ? (
              <DonutChart slices={v.allocation.filter((s) => s.value > 0.005)} />
            ) : (
              <EmptyState title="Aucune position" hint="Le portefeuille est intégralement en liquidités." />
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Positions" subtitle="Prix de marché issus des données chargées." />
        <CardBody className="overflow-x-auto">
          {portfolio.positions.length === 0 ? (
            <EmptyState
              title="Aucune position"
              hint="Achetez un actif virtuellement depuis la page Marchés pour commencer."
              action={<Button size="sm" onClick={() => navigate('/marches')}>Explorer les marchés</Button>}
            />
          ) : (
            <table className="w-full min-w-[720px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th-cell">Actif</th>
                  <th className="th-cell text-right">Quantité</th>
                  <th className="th-cell text-right">Prix moyen</th>
                  <th className="th-cell text-right">Cours</th>
                  <th className="th-cell text-right">Valeur</th>
                  <th className="td-cell text-right">P/L</th>
                  <th className="th-cell text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.positions.map((p) => {
                  const asset = ASSET_MAP[p.assetId];
                  const priceNow = prices[p.assetId] ?? p.avgCost;
                  const value = p.qty * priceNow;
                  const pnl = (priceNow - p.avgCost) * p.qty;
                  const pnlPct = p.avgCost > 0 ? ((priceNow - p.avgCost) / p.avgCost) * 100 : 0;
                  return (
                    <tr key={p.assetId} className="border-b border-line last:border-0">
                      <td className="td-cell">
                        <Link to={`/actif/${p.assetId}`} className="font-medium text-ink hover:text-brand-soft">
                          {asset?.symbol} <span className="text-[11px] font-normal text-ink-faint">{asset?.name}</span>
                        </Link>
                      </td>
                      <td className="td-cell text-right tabular-nums">{fmtNum(p.qty, 6)}</td>
                      <td className="td-cell text-right tabular-nums">{fmtPrice(p.avgCost)} €</td>
                      <td className="td-cell text-right tabular-nums">{fmtPrice(priceNow)} €</td>
                      <td className="td-cell text-right tabular-nums text-ink">{fmtEUR(value)}</td>
                      <td className={cx('td-cell text-right tabular-nums', pnl >= 0 ? 'text-up' : 'text-down')}>
                        {pnl >= 0 ? '+' : ''}{fmtEUR(pnl)} <span className="text-[10px]">({fmtPct(pnlPct, 1, true)})</span>
                      </td>
                      <td className="td-cell text-right">
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => { setTrade({ assetId: p.assetId, side: 'buy' }); setPrice(String(priceNow)); setQty('1'); }}>Acheter</Button>
                          <Button size="sm" variant="secondary" onClick={() => { setTrade({ assetId: p.assetId, side: 'sell' }); setPrice(String(priceNow)); setQty(String(p.qty)); }}>Vendre</Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Historique des transactions" subtitle="Chaque transaction est horodatée et conserve son prix de règlement." />
        <CardBody className="overflow-x-auto">
          {portfolio.txs.length === 0 ? (
            <EmptyState title="Aucune transaction" />
          ) : (
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-line">
                <tr>
                  <th className="th-cell">Date</th>
                  <th className="th-cell">Actif</th>
                  <th className="th-cell">Type</th>
                  <th className="th-cell text-right">Quantité</th>
                  <th className="th-cell text-right">Prix</th>
                  <th className="th-cell text-right">Frais</th>
                  <th className="th-cell text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.txs.slice(0, 40).map((t) => {
                  const asset = ASSET_MAP[t.assetId];
                  return (
                    <tr key={t.id} className="border-b border-line last:border-0">
                      <td className="td-cell text-xs text-ink-muted">{fmtDateTime(t.ts)}</td>
                      <td className="td-cell font-medium text-ink">{asset?.symbol}</td>
                      <td className="td-cell"><Badge tone={t.side === 'buy' ? 'up' : 'down'}>{t.side === 'buy' ? 'Achat' : 'Vente'}</Badge></td>
                      <td className="td-cell text-right tabular-nums">{fmtNum(t.qty, 6)}</td>
                      <td className="td-cell text-right tabular-nums">{fmtPrice(t.price)} €</td>
                      <td className="td-cell text-right tabular-nums text-ink-muted">{fmtEUR(t.fee)}</td>
                      <td className="td-cell text-right tabular-nums text-ink">{fmtEUR(t.qty * t.price)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {trade && tradeAsset ? (
        <Card className="border-brand/30">
          <CardHeader
            title={`${trade.side === 'buy' ? 'Achat' : 'Vente'} virtuel — ${tradeAsset.symbol}`}
            subtitle={`Frais ${fmtPct(FEE_RATE * 100, 2)} · Liquidités disponibles ${fmtEUR(v.cash)}`}
            action={<Button variant="ghost" size="sm" onClick={() => setTrade(null)}>Annuler</Button>}
          />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Quantité">
                <Input type="number" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
              </Field>
              <Field label="Prix unitaire (référence)">
                <Input type="number" min="0" step="any" value={price} onChange={(e) => setPrice(e.target.value)} />
              </Field>
            </div>
            <div className="rounded-xl border border-line bg-night-800/60 p-3 text-xs text-ink-muted">
              Total estimé : <strong className="text-ink">{fmtEUR(Number(qty || 0) * tradePrice)}</strong> · frais{' '}
              {fmtEUR(Number(qty || 0) * tradePrice * FEE_RATE)}.
            </div>
            <Button
              onClick={() => {
                if (trade.side === 'buy') buy(trade.assetId, Number(qty || 0), tradePrice, FEE_RATE);
                else sell(trade.assetId, Number(qty || 0), tradePrice, FEE_RATE);
                setTrade(null);
              }}
            >
              Confirmer {trade.side === 'buy' ? "l'achat" : 'la vente'}
            </Button>
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
