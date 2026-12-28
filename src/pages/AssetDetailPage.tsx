import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP, getClassLabel } from '../config/assets';
import { analyseAsset, RISK_LABEL } from '../lib/scanner';
import { summarize } from '../lib/stats';
import { fmtCompact, fmtDateTime, fmtEUR, fmtNum, fmtPct, fmtPrice, cx, timeAgo } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, KeyValue, Select, Skeleton, Tabs } from '../components/ui';
import { Icon } from '../components/Icon';
import { PriceChart, Sparkline } from '../components/charts';
import { useStore, useWatchlist } from '../store/useStore';

const FEE_RATE = 0.001; // 0,1 % — Paramétrable dans une future version

export function AssetDetailPage() {
  const { assetId = '' } = useParams();
  const navigate = useNavigate();
  const { snapshot, loading } = useMarket();
  const asset = ASSET_MAP[assetId];
  const snap = snapshot?.assets.find((a) => a.asset.id === assetId) ?? null;
  const analysis = useMemo(() => (snap ? analyseAsset(snap) : null), [snap]);
  const stats = useMemo(() => (snap ? summarize(snap.daily.map((p) => p.c), 252) : null), [snap]);
  const [range, setRange] = useState('180');
  const [mode, setMode] = useState<'area' | 'candles'>('area');
  const canCandles = snap?.ohlc ?? false;
  const watchlist = useWatchlist();
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const user = useStore((s) => s.user);
  const buy = useStore((s) => s.buy);
  const sell = useStore((s) => s.sell);
  const portfolio = useStore((s) => (s.user ? s.users[s.user.id]?.portfolio : undefined));
  const [trade, setTrade] = useState<null | 'buy' | 'sell'>(null);
  const [qty, setQty] = useState('1');

  if (!asset) {
    return (
      <EmptyState
        title="Actif introuvable"
        hint="Le symbole demandé n'existe pas dans le univers suivi."
        action={<Button onClick={() => navigate('/marches')}>Retour aux marchés</Button>}
      />
    );
  }

  const isFav = watchlist.includes(asset.id);
  const candles = useMemo(() => {
    if (!snap) return [];
    const days = Number(range);
    return snap.candles.slice(-days);
  }, [snap, range]);

  const position = portfolio?.positions.find((p) => p.assetId === asset.id);

  const rsiTone = analysis?.rsi14 == null ? 'neutral' : analysis.rsi14 >= 70 ? 'down' : analysis.rsi14 <= 30 ? 'up' : 'neutral';

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-night-700 text-xs font-semibold text-ink-soft">
              {asset.symbol.slice(0, 4)}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-semibold text-ink">{asset.name}</h1>
                <Badge tone="neutral">{asset.symbol}</Badge>
                <Badge tone="brand">{getClassLabel(asset.klass)}</Badge>
              </div>
              <div className="mt-1 text-xs text-ink-faint">
                {snapshot?.status === 'live' ? 'Cours en direct' : 'Données de démonstration'} · EUR
                {snap?.updatedAt ? ` · ${timeAgo(snap.updatedAt)}` : ''}
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isFav ? 'secondary' : 'outline'}
            onClick={() => toggleFavorite(asset.id)}
          >
            <Icon name="star" width={15} height={15} fill={isFav ? 'currentColor' : 'none'} /> {isFav ? 'Favori' : 'Ajouter aux favoris'}
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/simulateur?actif=${asset.id}`)}>
            <Icon name="target" width={15} height={15} /> Simuler
          </Button>
          <Button onClick={() => setTrade('buy')} disabled={!user}>
            <Icon name="chart" width={15} height={15} /> Acheter
          </Button>
        </div>
      </div>

      {!user ? (
        <div className="rounded-xl border border-line bg-night-850/70 px-4 py-3 text-xs text-ink-muted">
          Connectez-vous pour effectuer des achats virtuels et suivre vos positions.
        </div>
      ) : null}

      {/* Prix + variation */}
      <div className="flex flex-wrap items-end gap-6">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-ink-faint">Prix actuel</div>
          <div className="mt-1 text-4xl font-semibold tabular-nums text-ink">
            {loading ? <Skeleton className="h-10 w-40" /> : `${fmtPrice(analysis?.price ?? 0)} €`}
          </div>
        </div>
        {analysis?.change1d !== null && analysis ? (
          <div className={cx('pb-1 text-lg font-medium tabular-nums', analysis.change1d >= 0 ? 'text-up' : 'text-down')}>
            {fmtPct(analysis.change1d, 2, true)} <span className="text-xs text-ink-faint">24 h</span>
          </div>
        ) : null}
        <div className="ml-auto flex gap-6 pb-1 text-right">
          {[
            ['7 j', analysis?.change7d],
            ['30 j', analysis?.change30d],
            ['90 j', analysis?.change90d],
            ['1 an', analysis?.change1y],
          ].map(([label, v]) => (
            <div key={label as string}>
              <div className="text-[10px] uppercase tracking-wide text-ink-faint">{label}</div>
              <div className={cx('text-sm font-medium tabular-nums', (v as number ?? 0) >= 0 ? 'text-up' : 'text-down')}>
                {v === null || v === undefined ? '—' : fmtPct(v as number, 1, true)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Graphique */}
      <Card>
        <CardHeader
          title="Historique des prix"
          subtitle={canCandles ? 'Chandeliers réels, EUR.' : 'Clôtures, EUR — les données OHLC réelles ne sont pas disponibles pour cet actif.'}
          action={
            <div className="flex items-center gap-2">
              <Tabs
                active={range}
                onChange={setRange}
                tabs={[
                  { id: '30', label: '1 M' },
                  { id: '90', label: '3 M' },
                  { id: '180', label: '6 M' },
                  { id: '365', label: '1 A' },
                ]}
              />
              {canCandles ? (
                <Button variant="outline" size="sm" onClick={() => setMode(mode === 'area' ? 'candles' : 'area')}>
                  {mode === 'area' ? 'Bougies' : 'Ligne'}
                </Button>
              ) : null}
            </div>
          }
        />
        <CardBody>
          {snap && candles.length ? (
            <PriceChart candles={candles} mode={canCandles ? mode : 'area'} height={340} />
          ) : (
            <Skeleton className="h-[340px] w-full" />
          )}
        </CardBody>
      </Card>

      {/* Indicateurs + statistiques */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader title="Indicateurs techniques" subtitle="Calculés sur les clôtures quotidiennes." />
          <CardBody className="divide-y divide-line">
            <KeyValue k="RSI 14" v={<Badge tone={rsiTone}>{analysis?.rsi14?.toFixed(1) ?? '—'}</Badge>} />
            <KeyValue k="MACD" v={analysis?.macd != null ? fmtNum(analysis.macd, 3) : '—'} />
            <KeyValue k="Signal MACD" v={analysis?.macdSignal != null ? fmtNum(analysis.macdSignal, 3) : '—'} />
            <KeyValue k="Histogramme" v={<span className={cx((analysis?.macdHist ?? 0) >= 0 ? 'text-up' : 'text-down')}>{analysis?.macdHist != null ? fmtNum(analysis.macdHist, 3) : '—'}</span>} />
            <KeyValue k="SMA 20" v={analysis?.sma20 ? `${fmtPrice(analysis.sma20)} €` : '—'} />
            <KeyValue k="SMA 50" v={analysis?.sma50 ? `${fmtPrice(analysis.sma50)} €` : '—'} />
            <KeyValue k="ATR 14 (%)" v={analysis?.atr14Pct != null ? fmtPct(analysis.atr14Pct, 2) : '—'} />
            <KeyValue k="Position Bollinger" v={analysis?.bollingerPos != null ? `${(analysis.bollingerPos * 100).toFixed(0)} %` : '—'} />
            <KeyValue k="Z-score volume" v={analysis?.volumeZ != null ? analysis.volumeZ.toFixed(2) : '—'} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Statistiques" subtitle="Distribution des rendements logarithmiques quotidiens." />
          <CardBody className="divide-y divide-line">
            <KeyValue k="Volatilité annualisée" v={fmtPct((stats?.annualizedVol ?? 0) * 100, 1)} />
            <KeyValue k="Maximum drawdown" v={fmtPct((stats?.maxDrawdown ?? 0) * 100, 1)} />
            <KeyValue k="Sharpe (sans risque 0 %)" v={fmtNum(stats?.sharpe ?? 0, 2)} />
            <KeyValue k="Asymétrie" v={fmtNum(stats?.skew ?? 0, 2)} />
            <KeyValue k="Kurtosis excédentaire" v={fmtNum(stats?.kurt ?? 0, 2)} />
            <KeyValue k="Observations" v={fmtNum(stats?.n ?? 0, 0)} />
            <KeyValue k="Plus haut / plus bas" v={`${fmtPrice(stats?.max ?? 0)} / ${fmtPrice(stats?.min ?? 0)}`} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Risque estimé" subtitle="Volatilité + drawdown, pas une notation financière." />
          <CardBody>
            <div className="flex items-center gap-4">
              <Badge tone={analysis?.risk === 'faible' ? 'up' : analysis?.risk === 'modere' ? 'neutral' : analysis?.risk === 'eleve' ? 'warn' : 'down'} className="px-3 py-1 text-sm">
                {RISK_LABEL[analysis?.risk ?? 'modere']}
              </Badge>
              <span className="text-xs text-ink-muted">
                Basé sur la volatilité annualisée ({fmtPct((analysis?.volatilityAnnual ?? 0) * 100, 0)}) et le drawdown maximal.
              </span>
            </div>
            <div className="mt-5 space-y-3">
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-ink-muted"><span>Volatilité</span><span>{fmtPct((analysis?.volatilityAnnual ?? 0) * 100, 0)}</span></div>
                <div className="h-1.5 rounded-full bg-night-600"><div className="h-1.5 rounded-full bg-warn" style={{ width: `${Math.min(100, (analysis?.volatilityAnnual ?? 0) * 100)}%` }} /></div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-[11px] text-ink-muted"><span>Drawdown maximal</span><span>{fmtPct((analysis?.maxDrawdown ?? 0) * 100, 0)}</span></div>
                <div className="h-1.5 rounded-full bg-night-600"><div className="h-1.5 rounded-full bg-down" style={{ width: `${Math.min(100, (analysis?.maxDrawdown ?? 0) * 100)}%` }} /></div>
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-line bg-night-800/60 p-3 text-[11px] leading-relaxed text-ink-muted">
              Niveaux pivots : supports {analysis?.supports.map((s) => fmtPrice(s)).join(' · ') || '—'} ; résistances{' '}
              {analysis?.resistances.map((s) => fmtPrice(s)).join(' · ') || '—'}.
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Signaux */}
      <Card>
        <CardHeader title="Signaux détectés" subtitle="Chaque signal est expliqué ; aucun n'est une recommandation." />
        <CardBody>
          {analysis?.signals.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {analysis.signals.map((s) => (
                <div key={s.code} className="rounded-xl border border-line bg-night-800/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-ink">{s.label}</span>
                    <Badge tone={s.strength === 'fort' ? 'brand' : s.strength === 'moyen' ? 'neutral' : 'neutral'}>
                      Force {s.strength}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{s.explanation}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Aucun signal technique significatif" hint="Les indicateurs sont dans des zones neutres." />
          )}
        </CardBody>
      </Card>

      {/* Actualités */}
      <Card>
        <CardHeader title="Actualités associées" subtitle="Aucun flux n'est configuré pour le moment." />
        <CardBody>
          <EmptyState
            title="Flux d’actualités non disponible"
            hint="InvestPilot n'affiche pas d'articles inventés. Connectez une source de flux (RSS/API) certifiée pour afficher des actualités réelles, datées et sourcées."
          />
        </CardBody>
      </Card>

      {/* Position */}
      {position ? (
        <Card className="border-brand/25">
          <CardHeader title="Ma position virtuelle" subtitle="Portefeuille fictif — aucun argent réel." />
          <CardBody className="grid gap-4 sm:grid-cols-4">
            <KeyValue k="Quantité" v={fmtNum(position.qty, 6)} />
            <KeyValue k="Prix moyen d’achat" v={fmtEUR(position.avgCost)} />
            <KeyValue k="Valeur au cours actuel" v={fmtEUR(position.qty * (analysis?.price ?? 0))} />
            <KeyValue
              k="Plus-value latente"
              v={
                <span className={cx((analysis?.price ?? 0) >= position.avgCost ? 'text-up' : 'text-down')}>
                  {fmtPct((((analysis?.price ?? 0) - position.avgCost) / position.avgCost) * 100, 2, true)}
                </span>
              }
            />
          </CardBody>
        </Card>
      ) : null}

      {/* Modale achat / vente */}
      {trade ? (
        <Card className="border-brand/30">
          <CardHeader
            title={trade === 'buy' ? 'Achat virtuel' : 'Vente virtuelle'}
            subtitle={`${asset.name} · prix de référence ${fmtPrice(analysis?.price ?? 0)} € · frais ${fmtPct(FEE_RATE * 100, 2)}`}
            action={<Button variant="ghost" size="sm" onClick={() => setTrade(null)}>Annuler</Button>}
          />
          <CardBody className="space-y-4">
            <Field label="Quantité" hint={`Prix total estimé : ${fmtEUR(Number(qty || 0) * (analysis?.price ?? 0))}`}>
              <Input type="number" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
            </Field>
            <Field label="Prix unitaire (référence)" hint="Le prix réel de règlement dépendra du marché au moment de l'exécution.">
              <Input type="number" min="0" step="any" defaultValue={analysis?.price ?? 0} id="trade-price" />
            </Field>
            <div className="flex gap-2">
              <Button
                onClick={() => {
                  const price = Number((document.getElementById('trade-price') as HTMLInputElement)?.value ?? analysis?.price ?? 0);
                  if (trade === 'buy') buy(asset.id, Number(qty || 0), price, FEE_RATE);
                  else sell(asset.id, Number(qty || 0), price, FEE_RATE);
                  setTrade(null);
                }}
              >
                Confirmer {trade === 'buy' ? "l'achat" : 'la vente'}
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-ink-faint">
              Transaction virtuelle, exécutée au prix indicatif affiché et horodatée. Aucun transfert d'argent réel.
            </p>
          </CardBody>
        </Card>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Link to="/scanner"><Button variant="outline" size="sm">Voir dans le scanner</Button></Link>
        <Link to="/marches"><Button variant="ghost" size="sm">Retour aux marchés</Button></Link>
      </div>
    </div>
  );
}

export { Sparkline };
