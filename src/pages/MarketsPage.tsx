import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP, ASSETS, getClassLabel, type AssetClass } from '../config/assets';
import { analyseAsset, RISK_LABEL, type RiskLevel } from '../lib/scanner';
import { fmtCompact, fmtNum, fmtPct, fmtPrice, cx, timeAgo } from '../lib/format';
import { Badge, Card, EmptyState, Input, Skeleton, Tabs } from '../components/ui';
import { Icon } from '../components/Icon';
import { Sparkline } from '../components/charts';
import { useStore, useWatchlist } from '../store/useStore';

const riskTone: Record<RiskLevel, 'up' | 'warn' | 'down' | 'neutral'> = {
  faible: 'up',
  modere: 'neutral',
  eleve: 'warn',
  tres_eleve: 'down',
};

export function MarketsPage() {
  const { snapshot, loading } = useMarket();
  const [klass, setKlass] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'symbol' | 'change' | 'price' | 'volatility'>('symbol');
  const watchlist = useWatchlist();
  const toggleFavorite = useStore((s) => s.toggleFavorite);

  const rows = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.assets.map((s) => ({ snap: s, a: analyseAsset(s) }));
  }, [snapshot]);

  const filtered = useMemo(() => {
    let list = rows;
    if (klass !== 'all') list = list.filter((r) => r.snap.asset.klass === (klass as AssetClass));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.snap.asset.symbol.toLowerCase().includes(q) || r.snap.asset.name.toLowerCase().includes(q),
      );
    }
    const sorted = [...list];
    if (sort === 'symbol') sorted.sort((x, y) => x.snap.asset.symbol.localeCompare(y.snap.asset.symbol));
    if (sort === 'change') sorted.sort((x, y) => (y.a.change1d ?? 0) - (x.a.change1d ?? 0));
    if (sort === 'price') sorted.sort((x, y) => y.a.price - x.a.price);
    if (sort === 'volatility') sorted.sort((x, y) => y.a.volatilityAnnual - x.a.volatilityAnnual);
    return sorted;
  }, [rows, klass, query, sort]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const r of rows) c[r.snap.asset.klass] = (c[r.snap.asset.klass] ?? 0) + 1;
    return c;
  }, [rows]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Marchés</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {snapshot?.status === 'live' ? 'Cours en direct.' : 'Données de démonstration — non réelles.'}{' '}
            {snapshot?.updatedAt ? `Mis à jour ${timeAgo(snapshot.updatedAt)}.` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-faint">
          <Icon name="info" width={14} height={14} />
          <span>Les prix sont exprimés en EUR.</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          active={klass}
          onChange={setKlass}
          tabs={[
            { id: 'all', label: 'Tous', count: counts.all },
            { id: 'crypto', label: 'Cryptos', count: counts.crypto },
            { id: 'stock', label: 'Actions', count: counts.stock },
            { id: 'etf', label: 'ETF', count: counts.etf },
            { id: 'index', label: 'Indices', count: counts.index },
          ]}
        />
        <div className="relative ml-auto w-full sm:w-64">
          <Icon name="search" width={15} height={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un actif…"
            className="pl-9"
          />
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse">
            <thead className="border-b border-line bg-night-900/60">
              <tr>
                <th className="th-cell w-10"></th>
                <th className="th-cell">
                  <button onClick={() => setSort('symbol')} className="uppercase tracking-wide hover:text-ink">Actif</button>
                </th>
                <th className="th-cell text-right">
                  <button onClick={() => setSort('price')} className="uppercase tracking-wide hover:text-ink">Prix</button>
                </th>
                <th className="th-cell text-right">
                  <button onClick={() => setSort('change')} className="uppercase tracking-wide hover:text-ink">24 h</button>
                </th>
                <th className="th-cell text-right">7 j</th>
                <th className="th-cell text-right">Volatilité</th>
                <th className="th-cell text-right">Volume</th>
                <th className="th-cell">Tendance 3 mois</th>
                <th className="th-cell">Signal</th>
                <th className="th-cell">Risque</th>
              </tr>
            </thead>
            <tbody>
              {loading && !snapshot
                ? Array.from({ length: 8 }).map((_, i) => (
                    <tr key={i} className="border-b border-line">
                      <td colSpan={10} className="px-4 py-3"><Skeleton className="h-8 w-full" /></td>
                    </tr>
                  ))
                : filtered.map(({ snap, a }) => {
                    const asset = snap.asset;
                    const isFav = watchlist.includes(asset.id);
                    const spark = snap.daily.slice(-60).map((p) => p.c);
                    return (
                      <tr key={asset.id} className="border-b border-line last:border-0 hover:bg-night-800/50">
                        <td className="td-cell">
                          <button
                            onClick={() => toggleFavorite(asset.id)}
                            className={cx('rounded-md p-1 hover:bg-night-700', isFav ? 'text-warn' : 'text-ink-faint')}
                            aria-label="Favori"
                          >
                            <Icon name="star" width={15} height={15} fill={isFav ? 'currentColor' : 'none'} />
                          </button>
                        </td>
                        <td className="td-cell">
                          <Link to={`/actif/${asset.id}`} className="flex items-center gap-3">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-night-700 text-[10px] font-semibold text-ink-soft">
                              {asset.symbol.slice(0, 3)}
                            </span>
                            <span>
                              <span className="block text-sm font-semibold text-ink">{asset.symbol}</span>
                              <span className="block max-w-[180px] truncate text-[11px] text-ink-faint">{asset.name}</span>
                            </span>
                          </Link>
                          <span className="ml-11 text-[10px] text-ink-faint">{getClassLabel(asset.klass)}</span>
                        </td>
                        <td className="td-cell text-right font-medium tabular-nums text-ink">{fmtPrice(a.price)} €</td>
                        <td className={cx('td-cell text-right tabular-nums', (a.change1d ?? 0) >= 0 ? 'text-up' : 'text-down')}>
                          {fmtPct(a.change1d ?? 0, 2, true)}
                        </td>
                        <td className={cx('td-cell text-right tabular-nums', (a.change7d ?? 0) >= 0 ? 'text-up' : 'text-down')}>
                          {fmtPct(a.change7d ?? 0, 1, true)}
                        </td>
                        <td className="td-cell text-right tabular-nums text-ink-soft">{fmtPct(a.volatilityAnnual * 100, 0)}</td>
                        <td className="td-cell text-right tabular-nums text-ink-muted">
                          {snap.quote?.volume24 ? fmtCompact(snap.quote.volume24) : '—'}
                        </td>
                        <td className="td-cell"><Sparkline values={spark} positive={(a.change90d ?? 0) >= 0} width={110} height={28} /></td>
                        <td className="td-cell">
                          <div className="flex flex-wrap gap-1">
                            {a.signals.slice(0, 2).map((s) => (
                              <Badge
                                key={s.code}
                                tone={
                                  s.code === 'overbought' || s.code === 'trend_down' || s.code === 'momentum_down' || s.code === 'breakout_support'
                                    ? 'down'
                                    : s.code === 'oversold' || s.code === 'breakout_resistance'
                                      ? 'warn'
                                      : s.code === 'invalidated'
                                        ? 'neutral'
                                        : 'up'
                                }
                              >
                                {s.label}
                              </Badge>
                            ))}
                          </div>
                        </td>
                        <td className="td-cell">
                          <Badge tone={riskTone[a.risk]}>{RISK_LABEL[a.risk]}</Badge>
                        </td>
                      </tr>
                    );
                  })}
            </tbody>
          </table>
        </div>
        {!loading && filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState title="Aucun actif ne correspond" hint="Modifiez votre recherche ou la catégorie sélectionnée." />
          </div>
        ) : null}
      </Card>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        Les signaux sont des observations techniques calculées sur les séries chargées (moyennes mobiles, RSI, MACD,
        Bollinger, ATR, volume, pivots). Ce ne sont ni des recommandations ni des prévisions. Les risques sont estimés à
        partir de la volatilité annualisée et du maximum drawdown.
        {snapshot?.status !== 'live' ? ' Données actuellement simulées.' : ''}
      </p>
    </div>
  );
}

export { ASSET_MAP, ASSETS, fmtNum };
