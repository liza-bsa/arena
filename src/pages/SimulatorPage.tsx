import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP, ASSETS, getClassLabel } from '../config/assets';
import { logReturns, runSimulation, summarize, type SimResult } from '../lib/stats';
import { fmtEUR, fmtNum, fmtPct, cx, timeAgo } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Select, Skeleton } from '../components/ui';
import { Icon } from '../components/Icon';
import { DistributionChart } from '../components/charts';

const AMOUNTS = [10, 20, 50, 100, 500];
const DURATIONS = [
  { min: 10, label: '10 minutes' },
  { min: 30, label: '30 minutes' },
  { min: 60, label: '1 heure' },
  { min: 240, label: '4 heures' },
  { min: 1440, label: '24 heures' },
  { min: 10080, label: '7 jours' },
  { min: 43200, label: '30 jours' },
];
const PRESET_TARGETS = [
  { kind: 'gain', value: 1, label: '+1 €' },
  { kind: 'gain', value: 5, label: '+5 €' },
  { kind: 'gain', value: 10, label: '+10 €' },
  { kind: 'pct', value: 1, label: '+1 %' },
  { kind: 'pct', value: 5, label: '+5 %' },
];

const STEP_HOURLY_MIN = 60;
const STEP_DAILY_MIN = 1440;

function PathsChart({ paths, target }: { paths: number[][]; target?: number }) {
  if (!paths.length) return null;
  const width = 560;
  const height = 180;
  const all = paths.flat();
  const min = Math.min(...all);
  const max = Math.max(...all);
  const range = max - min || 1;
  const lines = paths.slice(0, 24).map((p, i) => {
    const step = width / Math.max(1, p.length - 1);
    const d = p.map((v, j) => `${j === 0 ? 'M' : 'L'}${(j * step).toFixed(1)},${(height - 4 - ((v - min) / range) * (height - 8)).toFixed(1)}`).join(' ');
    return <path key={i} d={d} fill="none" stroke="#3d7bff" strokeWidth="1" opacity={0.18 + (i % 3) * 0.08} />;
  });
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full">
      {lines}
      {target !== undefined ? (
        <line x1="0" x2={width} y1={height - 4 - ((target - min) / range) * (height - 8)} y2={height - 4 - ((target - min) / range) * (height - 8)} stroke="#f5a524" strokeDasharray="4 4" strokeWidth="1" />
      ) : null}
    </svg>
  );
}

function ProbabilityCard({ label, value, tone, hint }: { label: string; value: string; tone: 'up' | 'down' | 'neutral' | 'warn'; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-night-800/70 p-4">
      <div className="text-[11px] uppercase tracking-wide text-ink-faint">{label}</div>
      <div className={cx('mt-1.5 text-2xl font-semibold tabular-nums', tone === 'up' ? 'text-up' : tone === 'down' ? 'text-down' : tone === 'warn' ? 'text-warn' : 'text-ink')}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-[10.5px] text-ink-muted">{hint}</div> : null}
    </div>
  );
}

export function SimulatorPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { snapshot, loading } = useMarket();

  const [assetId, setAssetId] = useState(params.get('actif') || 'btc');
  const [amount, setAmount] = useState<number>(10);
  const [customAmount, setCustomAmount] = useState('');
  const [duration, setDuration] = useState<number>(60);
  const [targetKind, setTargetKind] = useState<'gain' | 'pct'>('gain');
  const [targetValue, setTargetValue] = useState<number>(1);
  const [lossThreshold, setLossThreshold] = useState<number>(1);
  const [feeRate, setFeeRate] = useState<number>(0.001);
  const [spreadBps, setSpreadBps] = useState<number>(5);
  const [method, setMethod] = useState<'both' | 'bootstrap' | 'gbm'>('both');
  const [nPaths, setNPaths] = useState<number>(4000);

  const asset = ASSET_MAP[assetId];
  const snap = snapshot?.assets.find((a) => a.asset.id === assetId) ?? null;

  const series = useMemo(() => {
    if (!snap) return null;
    if (snap.hourly && snap.hourly.length >= 60) {
      return { points: snap.hourly, stepMin: STEP_HOURLY_MIN, label: 'horaires' };
    }
    return { points: snap.daily, stepMin: STEP_DAILY_MIN, label: 'quotidiennes' };
  }, [snap]);

  const result: SimResult | null = useMemo(() => {
    if (!snap || !series || !asset) return null;
    const stepMin = series.stepMin;
    const H = Math.floor(duration / stepMin);
    const closes = series.points.map((p) => p.c);
    const rets = logReturns(closes);
    const pricesPerYear = (365 * 24 * 60) / stepMin;
    const S0 = closes[closes.length - 1];
    const targetGain =
      targetKind === 'gain' ? targetValue : (targetValue / 100) * S0;
    const res = runSimulation(
      {
        S0,
        horizon: H,
        nPaths,
        periodsPerYear: pricesPerYear,
        method,
        feeRate,
        spreadBps,
        returns: rets,
        trainRatio: 0.75,
        seed: 20261228,
      },
      { targetGain, lossThreshold, amount },
    );
    return res;
  }, [snap, series, asset, duration, targetKind, targetValue, lossThreshold, amount, feeRate, spreadBps, method, nPaths]);

  const insufficient = !result?.insufficient && series ? Math.floor(duration / series.stepMin) < 1 : true;

  const stats = useMemo(() => (snap ? summarize(snap.daily.map((p) => p.c), 252) : null), [snap]);

  const stepMin = series?.stepMin ?? STEP_DAILY_MIN;
  const stepsInYear = (365 * 24 * 60) / stepMin;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Simulateur de probabilités</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-muted">
          Une estimation statistique calculée à partir de rendements historiques réels. Ce n'est ni une prévision, ni une
          garantie de gain, ni un conseil en investissement.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* ------------------------- Paramètres ------------------------- */}
        <Card className="lg:col-span-2">
          <CardHeader title="Paramètres de simulation" subtitle="Choisissez l'actif, le montant, la durée et l'objectif." />
          <CardBody className="space-y-4">
            <Field label="Actif">
              <Select value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                {(['crypto', 'stock', 'etf', 'index'] as const).map((k) => (
                  <optgroup key={k} label={getClassLabel(k)}>
                    {ASSETS.filter((a) => a.klass === k).map((a) => (
                      <option key={a.id} value={a.id}>{a.symbol} — {a.name}</option>
                    ))}
                  </optgroup>
                ))}
              </Select>
            </Field>

            <Field label="Montant investi" hint="Capital fictif, sans argent réel.">
              <div className="flex flex-wrap gap-2">
                {AMOUNTS.map((a) => (
                  <button
                    key={a}
                    onClick={() => { setAmount(a); setCustomAmount(''); }}
                    className={cx(
                      'rounded-lg border px-3 py-1.5 text-xs font-medium',
                      amount === a && !customAmount ? 'border-brand/50 bg-brand/15 text-brand-soft' : 'border-line text-ink-muted hover:text-ink',
                    )}
                  >
                    {a} €
                  </button>
                ))}
                <Input
                  type="number"
                  min="0"
                  placeholder="Autre"
                  value={customAmount}
                  onChange={(e) => { setCustomAmount(e.target.value); const v = Number(e.target.value); if (v > 0) setAmount(v); }}
                  className="w-24"
                />
              </div>
            </Field>

            <Field label="Durée" hint={series ? `Granularité disponible : ${series.label} (${series.stepMin} min).` : undefined}>
              <div className="grid grid-cols-2 gap-2">
                {DURATIONS.map((d) => (
                  <button
                    key={d.min}
                    onClick={() => setDuration(d.min)}
                    className={cx(
                      'rounded-lg border px-3 py-2 text-left text-xs font-medium',
                      duration === d.min ? 'border-brand/50 bg-brand/15 text-brand-soft' : 'border-line text-ink-muted hover:text-ink',
                    )}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Objectif">
              <div className="mb-2 flex flex-wrap gap-2">
                {PRESET_TARGETS.map((t) => {
                  const active = targetKind === t.kind && targetValue === t.value;
                  return (
                    <button
                      key={t.label}
                      onClick={() => { setTargetKind(t.kind as 'gain' | 'pct'); setTargetValue(t.value); }}
                      className={cx(
                        'rounded-lg border px-3 py-1.5 text-xs font-medium',
                        active ? 'border-up/50 bg-up/15 text-up' : 'border-line text-ink-muted hover:text-ink',
                      )}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Input
                  type="number"
                  step="any"
                  value={targetValue}
                  onChange={(e) => setTargetValue(Number(e.target.value))}
                />
                <Select value={targetKind} onChange={(e) => setTargetKind(e.target.value as 'gain' | 'pct')} className="w-24">
                  <option value="gain">€</option>
                  <option value="pct">%</option>
                </Select>
              </div>
            </Field>

            <Field label="Seuil de perte mesuré" hint="Probabilité de perdre au moins ce montant.">
              <Input type="number" min="0" step="any" value={lossThreshold} onChange={(e) => setLossThreshold(Number(e.target.value))} />
            </Field>

            <div className="rounded-xl border border-line bg-night-800/60 p-3">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Frais et spread</div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Frais (%)">
                  <Input type="number" step="0.01" min="0" value={feeRate * 100} onChange={(e) => setFeeRate(Number(e.target.value) / 100)} />
                </Field>
                <Field label="Spread (points de base)">
                  <Input type="number" step="1" min="0" value={spreadBps} onChange={(e) => setSpreadBps(Number(e.target.value))} />
                </Field>
              </div>
            </div>

            <Field label="Méthode">
              <Select value={method} onChange={(e) => setMethod(e.target.value as 'both' | 'bootstrap' | 'gbm')}>
                <option value="both">Bootstrap historique + marche aléatoire</option>
                <option value="bootstrap">Bootstrap historique uniquement</option>
                <option value="gbm">Marche aléatoire (GBM) uniquement</option>
              </Select>
            </Field>

            <Field label="Nombre de trajectoires">
              <Select value={nPaths} onChange={(e) => setNPaths(Number(e.target.value))}>
                <option value={2000}>2 000</option>
                <option value={4000}>4 000</option>
                <option value={10000}>10 000</option>
              </Select>
            </Field>

            <Button className="w-full" onClick={() => navigate(`/actif/${assetId}`)}>
              Voir la fiche de l’actif
            </Button>
          </CardBody>
        </Card>

        {/* -------------------------- Résultats -------------------------- */}
        <div className="space-y-4 lg:col-span-3">
          {!snap || loading ? (
            <Card><CardBody><Skeleton className="h-72 w-full" /></CardBody></Card>
          ) : insufficient ? (
            <Card>
              <CardHeader title="Données insuffisantes pour cet horizon" />
              <CardBody>
                <EmptyState
                  title="Probabilité non calculable"
                  hint={`La série disponible pour ${asset.symbol} est ${series?.label} (pas de ${stepMin} minutes). Un horizon de ${duration} minutes est plus court que la granularité des données : afficher une probabilité serait trompeur. Choisissez une durée d'au moins ${stepMin} minutes, ou un actif disposant de données intrajournalières.`}
                />
                <div className="mt-4 rounded-xl border border-line bg-night-800/60 p-3 text-[11px] leading-relaxed text-ink-muted">
                  Pourquoi ? Une probabilité fiable exige des rendements observés à une échelle proche de l'horizon. Avec
                  des données quotidiennes, il est impossible d'estimer fidèlement un mouvement de 10 minutes.
                </div>
              </CardBody>
            </Card>
          ) : result?.insufficient ? (
            <Card>
              <CardHeader title="Historique insuffisant" />
              <CardBody>
                <EmptyState title="Trop peu d'observations" hint={result.reason} />
              </CardBody>
            </Card>
          ) : result ? (
            <>
              <Card>
                <CardHeader
                  title="Résultat de la simulation"
                  subtitle={`${asset.symbol} · ${fmtEUR(amount)} · ${DURATIONS.find((d) => d.min === duration)?.label} · objectif ${
                    targetKind === 'gain' ? `+${fmtEUR(targetValue)}` : `+${targetValue} %`
                  }`}
                  action={<Badge tone={result.confidence === 'haute' ? 'up' : result.confidence === 'moyenne' ? 'brand' : 'warn'}>Confiance {result.confidence}</Badge>}
                />
                <CardBody>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <ProbabilityCard label="Probabilité d’atteindre l’objectif" value={fmtPct(result.pGainTarget * 100, 1)} tone="up" />
                    <ProbabilityCard label="Probabilité de perdre" value={fmtPct(result.pLoss * 100, 1)} tone="down" />
                    <ProbabilityCard label={`Perte ≥ ${fmtEUR(lossThreshold)}`} value={fmtPct(result.pLossBeyond * 100, 1)} tone="warn" />
                    <ProbabilityCard label="Niveau d’incertitude" value={result.confidence} tone="neutral" hint="Qualité de l'estimation." />
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-line bg-night-800/60 p-3">
                      <div className="text-[10px] uppercase tracking-wide text-ink-faint">Gain attendu</div>
                      <div className={cx('mt-1 text-lg font-semibold tabular-nums', result.expectedGain >= 0 ? 'text-up' : 'text-down')}>
                        {result.expectedGain >= 0 ? '+' : ''}{fmtEUR(result.expectedGain)}
                      </div>
                    </div>
                    <div className="rounded-xl border border-line bg-night-800/60 p-3">
                      <div className="text-[10px] uppercase tracking-wide text-ink-faint">Perte attendue (scénarios négatifs)</div>
                      <div className="mt-1 text-lg font-semibold tabular-nums text-down">−{fmtEUR(Math.abs(result.expectedLoss))}</div>
                    </div>
                    <div className="rounded-xl border border-line bg-night-800/60 p-3">
                      <div className="text-[10px] uppercase tracking-wide text-ink-faint">Perte potentielle (95 %)</div>
                      <div className="mt-1 text-lg font-semibold tabular-nums text-warn">−{fmtEUR(result.var95)}</div>
                    </div>
                    <div className="rounded-xl border border-line bg-night-800/60 p-3">
                      <div className="text-[10px] uppercase tracking-wide text-ink-faint">Volatilité annualisée</div>
                      <div className="mt-1 text-lg font-semibold tabular-nums text-ink">{fmtPct(result.volAnnual * 100, 1)}</div>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    <div>
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink-soft">Distribution des gains simulés</span>
                        <span className="text-[10px] text-ink-faint">{result.nPaths.toLocaleString('fr-FR')} trajectoires</span>
                      </div>
                      <DistributionChart bins={result.distribution} target={targetKind === 'gain' ? targetValue : (targetValue / 100) * (snap.quote?.price ?? 0)} />
                      <div className="mt-2 flex justify-between text-[10px] text-ink-faint">
                        <span>{fmtEUR(Math.min(...result.distribution.map((b) => b.bin)))}</span>
                        <span>{fmtEUR(Math.max(...result.distribution.map((b) => b.bin)))}</span>
                      </div>
                    </div>
                    <div>
                      <div className="mb-2 text-xs font-semibold text-ink-soft">Échantillon de trajectoires</div>
                      <PathsChart paths={result.pathsSample} target={targetKind === 'gain' ? (snap.quote?.price ?? 0) + targetValue : undefined} />
                      <div className="mt-1 text-[10px] text-ink-faint">24 trajectoires tirées au hasard parmi {result.nPaths.toLocaleString('fr-FR')}.</div>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardHeader title="Détail statistique et méthodologie" subtitle="Tous les chiffres proviennent du calcul ci-dessus." />
                <CardBody>
                  <div className="grid gap-x-8 sm:grid-cols-2">
                    <div className="divide-y divide-line">
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Gain médian simulé</span><span className="tabular-nums text-ink">{fmtEUR(result.medianGain)}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Intervalle à 90 % (5 % – 95 %)</span><span className="tabular-nums text-ink">{fmtEUR(result.q05)} à {fmtEUR(result.q95)}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Volatilité sur l’horizon</span><span className="tabular-nums text-ink">{fmtPct(result.volPeriod * 100, 2)}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Dérive annualisée estimée</span><span className="tabular-nums text-ink">{fmtPct(result.driftAnnual * 100, 1, true)}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Frais estimés (entrée)</span><span className="tabular-nums text-ink">{fmtEUR(result.feeCost)}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Spread estimé</span><span className="tabular-nums text-ink">{fmtEUR(result.spreadCost)}</span></div>
                    </div>
                    <div className="divide-y divide-line">
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Observations utilisées</span><span className="tabular-nums text-ink">{result.dataPoints}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Données de calibration</span><span className="tabular-nums text-ink">{result.trainPoints}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Données de test (non utilisées)</span><span className="tabular-nums text-ink">{result.testPoints}</span></div>
                      <div className="flex justify-between py-2 text-sm">
                        <span className="text-ink-muted">Taux de réussite observé sur la période de test</span>
                        <span className="tabular-nums text-ink">{result.observedHitRate == null ? '—' : fmtPct(result.observedHitRate * 100, 1)}</span>
                      </div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Méthode</span><span className="text-ink">{method === 'both' ? 'Bootstrap + GBM' : method === 'bootstrap' ? 'Bootstrap historique' : 'Marche aléatoire'}</span></div>
                      <div className="flex justify-between py-2 text-sm"><span className="text-ink-muted">Granularité</span><span className="text-ink">{series?.label} · {stepsInYear.toLocaleString('fr-FR')} pas/an</span></div>
                    </div>
                  </div>

                  {result.warnings.length ? (
                    <div className="mt-4 rounded-xl border border-warn/30 bg-warn/10 p-3">
                      <div className="mb-1.5 text-xs font-semibold text-warn">Limites statistiques</div>
                      <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-warn/90">
                        {result.warnings.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    </div>
                  ) : null}

                  <div className="mt-4 rounded-xl border border-line bg-night-800/60 p-3 text-[11px] leading-relaxed text-ink-muted">
                    <strong className="text-ink-soft">Ce que ce résultat signifie.</strong> Sur {result.nPaths.toLocaleString('fr-FR')} trajectoires
                    simulées à partir de {result.trainPoints} rendements historiques de calibration, {fmtPct(result.pGainTarget * 100, 1)} atteignent
                    votre objectif et {fmtPct(result.pLoss * 100, 1)} se terminent en perte. Ce sont des fréquences observées dans un
                    modèle, pas des promesses. Le modèle suppose des rendements stationnaires et une volatilité constante ;
                    les marchés réels connaissent des régimes, des sauts et des corrélations extrêmes que le modèle ne capture pas.
                    {snap?.updatedAt ? ` Données chargées : ${timeAgo(snap.updatedAt)}.` : ''}
                  </div>
                </CardBody>
              </Card>
            </>
          ) : null}
        </div>
      </div>

      <p className="text-[11px] leading-relaxed text-ink-faint">
        Le simulateur n'utilise jamais de données de démonstration pour produire un résultat sans l'indiquer. Si la source
        est indisponible, le bandeau « MODE DÉMONSTRATION » est visible et les résultats sont invalides pour une
        utilisation réelle. Voir la <a href="/methodologie" className="link-brand">méthodologie complète</a>.
      </p>
    </div>
  );
}
