import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP } from '../config/assets';
import { analyseSnapshot, CATEGORY_LABEL, RISK_LABEL, type Category, type RiskLevel } from '../lib/scanner';
import { fmtPct, fmtPrice, cx, timeAgo } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Tabs } from '../components/ui';
import { Icon } from '../components/Icon';
import { useStore } from '../store/useStore';

const riskTone: Record<RiskLevel, 'up' | 'neutral' | 'warn' | 'down'> = {
  faible: 'up',
  modere: 'neutral',
  eleve: 'warn',
  tres_eleve: 'down',
};

const CATEGORY_ORDER: Category[] = ['opportunites', 'tendances_positives', 'tendances_negatives', 'forte_volatilite', 'signaux_invalides'];

export function ScannerPage() {
  const { snapshot, loading } = useMarket();
  const user = useStore((s) => s.user);
  const [cat, setCat] = useState<string>('all');

  const analyses = useMemo(() => (snapshot ? analyseSnapshot(snapshot.assets) : []), [snapshot]);
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: analyses.length };
    for (const a of analyses) for (const k of a.categories) c[k] = (c[k] ?? 0) + 1;
    return c;
  }, [analyses]);

  const filtered = useMemo(
    () => (cat === 'all' ? analyses : analyses.filter((a) => a.categories.includes(cat as Category))),
    [analyses, cat],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Market scanner</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Surveillance automatique des tendances, du momentum, de la volatilité, des volumes et des niveaux pivots.
            Les signaux sont des observations techniques, jamais des recommandations.
          </p>
        </div>
        <span className="text-[11px] text-ink-faint">
          {snapshot?.updatedAt ? `Analysé ${timeAgo(snapshot.updatedAt)}` : ''}
        </span>
      </div>

      <Tabs
        active={cat}
        onChange={setCat}
        tabs={[
          { id: 'all', label: 'Tous', count: counts.all },
          ...CATEGORY_ORDER.map((k) => ({ id: k, label: CATEGORY_LABEL[k], count: counts[k] ?? 0 })),
        ]}
      />

      {loading && !snapshot ? (
        <Card><CardBody className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-14 animate-pulse rounded-xl bg-night-700/60" />)}</CardBody></Card>
      ) : filtered.length === 0 ? (
        <EmptyState title="Aucun actif dans cette catégorie" hint="Modifiez le filtre ou revenez plus tard." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead className="border-b border-line bg-night-900/60">
                <tr>
                  <th className="th-cell">Actif</th>
                  <th className="th-cell text-right">Prix</th>
                  <th className="th-cell text-right">Variation 24 h</th>
                  <th className="th-cell">Signal</th>
                  <th className="th-cell">Risque</th>
                  <th className="th-cell">Dernière mise à jour</th>
                  <th className="th-cell" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => {
                  const asset = ASSET_MAP[a.assetId];
                  const main = a.signals[0];
                  return (
                    <tr key={a.assetId} className="border-b border-line last:border-0 hover:bg-night-800/50">
                      <td className="td-cell">
                        <div className="flex items-center gap-3">
                          <span className="grid h-8 w-8 place-items-center rounded-lg bg-night-700 text-[10px] font-semibold text-ink-soft">
                            {asset?.symbol.slice(0, 3)}
                          </span>
                          <span>
                            <span className="block text-sm font-semibold text-ink">{asset?.symbol}</span>
                            <span className="block max-w-[160px] truncate text-[11px] text-ink-faint">{asset?.name}</span>
                          </span>
                        </div>
                      </td>
                      <td className="td-cell text-right tabular-nums text-ink">{fmtPrice(a.price)} €</td>
                      <td className={cx('td-cell text-right tabular-nums', (a.change1d ?? 0) >= 0 ? 'text-up' : 'text-down')}>
                        {fmtPct(a.change1d ?? 0, 2, true)}
                      </td>
                      <td className="td-cell">
                        {main ? (
                          <div>
                            <Badge tone={main.code.includes('down') || main.code === 'overbought' ? 'down' : main.code === 'oversold' ? 'warn' : main.code === 'invalidated' ? 'neutral' : 'up'}>
                              {main.label}
                            </Badge>
                            <p className="mt-1.5 max-w-[320px] text-[11px] leading-relaxed text-ink-muted">{main.explanation}</p>
                          </div>
                        ) : (
                          <span className="text-xs text-ink-faint">Neutre</span>
                        )}
                      </td>
                      <td className="td-cell"><Badge tone={riskTone[a.risk]}>{RISK_LABEL[a.risk]}</Badge></td>
                      <td className="td-cell text-xs text-ink-muted">
                        {snapshot?.assets.find((s) => s.asset.id === a.assetId)?.updatedAt
                          ? timeAgo(snapshot.assets.find((s) => s.asset.id === a.assetId)!.updatedAt!)
                          : '—'}
                      </td>
                      <td className="td-cell text-right">
                        <Link to={`/actif/${a.assetId}`}>
                          <Button variant="ghost" size="sm">Détail</Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="rounded-2xl border border-line bg-night-850/60 p-5">
        <div className="flex items-start gap-3">
          <Icon name="info" width={18} height={18} className="mt-0.5 shrink-0 text-brand-soft" />
          <div className="text-xs leading-relaxed text-ink-muted">
            <strong className="text-ink-soft">Comment sont produits les signaux.</strong> Le scanner calcule les moyennes
            mobiles 20/50, le RSI 14, le MACD (12,26,9), les bandes de Bollinger (20,2), l'ATR 14, le z-score du volume et
            les pivots locaux sur les séries chargées. Un signal apparaît lorsque plusieurs indicateurs convergent ; il
            reste une observation, pas une prédiction. Un signal « invalidé » signale qu'un signal précédent a été contredit
            par l'action des prix. {snapshot?.status !== 'live' ? 'Les données actuelles sont simulées à des fins de démonstration.' : ''}
            {user ? '' : ' Connectez-vous pour créer des alertes sur ces signaux.'}
          </div>
        </div>
      </div>
    </div>
  );
}
