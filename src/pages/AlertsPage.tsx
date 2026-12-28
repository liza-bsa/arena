import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP, ASSETS, getClassLabel } from '../config/assets';
import { analyseAsset, RISK_LABEL } from '../lib/scanner';
import { fmtDateTime, fmtPct, fmtPrice, cx, timeAgo } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Input, Select, Toggle } from '../components/ui';
import { Icon } from '../components/Icon';
import { useAlerts, useStore } from '../store/useStore';
import type { AlertKind, AlertRecord } from '../store/useStore';

const KIND_LABEL: Record<AlertKind, string> = {
  price_above: 'Le prix dépasse',
  price_below: 'Le prix passe sous',
  pct_change: 'Variation 24 h supérieure à',
  volatility: 'Volatilité annualisée supérieure à',
  indicator: 'RSI atteint',
  signal: 'Nouveau signal technique',
};

const KIND_UNIT: Record<AlertKind, string> = {
  price_above: '€',
  price_below: '€',
  pct_change: '%',
  volatility: '%',
  indicator: '',
  signal: '',
};

export function AlertsPage() {
  const { snapshot } = useMarket();
  const navigate = useNavigate();
  const user = useStore((s) => s.user);
  const alerts = useAlerts();
  const addAlert = useStore((s) => s.addAlert);
  const updateAlert = useStore((s) => s.updateAlert);
  const deleteAlert = useStore((s) => s.deleteAlert);
  const triggerAlert = useStore((s) => s.triggerAlert);
  const pushToast = useStore((s) => s.pushToast);

  const [assetId, setAssetId] = useState('btc');
  const [kind, setKind] = useState<AlertKind>('price_above');
  const [threshold, setThreshold] = useState('100000');
  const [cooldown, setCooldown] = useState(60);
  const [channels, setChannels] = useState({ inapp: true, browser: false, email: false, telegram: false });
  const [showForm, setShowForm] = useState(false);

  const analyses = useMemo(() => {
    const map: Record<string, ReturnType<typeof analyseAsset>> = {};
    snapshot?.assets.forEach((s) => (map[s.asset.id] = analyseAsset(s)));
    return map;
  }, [snapshot]);

  const notifyBrowser = async (title: string, body: string) => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') await Notification.requestPermission();
    if (Notification.permission === 'granted') new Notification(title, { body });
  };

  // Évaluation périodique des alertes actives (pas de spam : délai de répit).
  const lastRun = useRef(0);
  useEffect(() => {
    if (!user || !snapshot) return;
    const now = Date.now();
    if (now - lastRun.current < 30_000) return;
    lastRun.current = now;
    for (const alert of alerts) {
      if (!alert.active) continue;
      const a = analyses[alert.assetId];
      if (!a) continue;
      if (alert.lastTriggered && now - alert.lastTriggered < alert.cooldownMin * 60_000) continue;

      let fired = false;
      let message = '';
      switch (alert.kind) {
        case 'price_above':
          fired = a.price >= alert.threshold;
          message = `${ASSET_MAP[alert.assetId]?.symbol} à ${fmtPrice(a.price)} € (seuil ${fmtPrice(alert.threshold)} €)`;
          break;
        case 'price_below':
          fired = a.price <= alert.threshold;
          message = `${ASSET_MAP[alert.assetId]?.symbol} à ${fmtPrice(a.price)} € (seuil ${fmtPrice(alert.threshold)} €)`;
          break;
        case 'pct_change':
          fired = Math.abs(a.change1d ?? 0) >= alert.threshold;
          message = `${ASSET_MAP[alert.assetId]?.symbol} : ${fmtPct(a.change1d ?? 0, 2, true)} sur 24 h (seuil ${alert.threshold} %)`;
          break;
        case 'volatility':
          fired = a.volatilityAnnual * 100 >= alert.threshold;
          message = `${ASSET_MAP[alert.assetId]?.symbol} : volatilité ${fmtPct(a.volatilityAnnual * 100, 1)} (seuil ${alert.threshold} %)`;
          break;
        case 'indicator':
          fired = a.rsi14 !== null && a.rsi14 >= alert.threshold;
          message = `${ASSET_MAP[alert.assetId]?.symbol} : RSI ${a.rsi14?.toFixed(1)} (seuil ${alert.threshold})`;
          break;
        case 'signal':
          fired = a.signals.length > 0;
          message = a.signals.length ? `${ASSET_MAP[alert.assetId]?.symbol} : ${a.signals.map((s) => s.label).join(', ')}` : '';
          break;
      }
      if (fired) {
        triggerAlert(alert.id, message);
        if (alert.channels.inapp) pushToast(`Alerte : ${message}`, 'info');
        if (alert.channels.browser) void notifyBrowser('InvestPilot — alerte', message);
        if (alert.channels.email) pushToast("E-mail non configuré (aucun envoi réel).", 'info');
        if (alert.channels.telegram) pushToast("Telegram non configuré (aucun envoi réel).", 'info');
      }
    }
  }, [snapshot, alerts, analyses, user, triggerAlert, pushToast]);

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-ink">Centre d’alertes</h1>
        <EmptyState
          title="Connectez-vous pour gérer vos alertes"
          hint="Les alertes sont propres à chaque compte : prix, variation, volatilité, indicateur ou signal technique."
          action={<Button onClick={() => navigate('/inscription')}>Créer un compte</Button>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Centre d’alertes</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Alertes personnalisables, activables, désactivables et supprimables. Un délai de répit évite les notifications
            répétitives.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)}>
          <Icon name="bell" width={15} height={15} /> {showForm ? 'Masquer le formulaire' : 'Nouvelle alerte'}
        </Button>
      </div>

      {showForm ? (
        <Card>
          <CardHeader title="Nouvelle alerte" subtitle="L'alerte est évaluée à chaque rafraîchissement des données." />
          <CardBody className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Actif">
                <Select value={assetId} onChange={(e) => setAssetId(e.target.value)}>
                  {ASSETS.map((a) => (
                    <option key={a.id} value={a.id}>{a.symbol} — {a.name} ({getClassLabel(a.klass)})</option>
                  ))}
                </Select>
              </Field>
              <Field label="Condition">
                <Select value={kind} onChange={(e) => setKind(e.target.value as AlertKind)}>
                  {(Object.keys(KIND_LABEL) as AlertKind[]).map((k) => (
                    <option key={k} value={k}>{KIND_LABEL[k]}</option>
                  ))}
                </Select>
              </Field>
              <Field label={`Seuil ${KIND_UNIT[kind] ? `(${KIND_UNIT[kind]})` : ''}`}>
                <Input type="number" step="any" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
              </Field>
              <Field label="Délai de répit (minutes)" hint="Évite les déclenchements répétés.">
                <Input type="number" min="0" value={cooldown} onChange={(e) => setCooldown(Number(e.target.value))} />
              </Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle checked={channels.inapp} onChange={(v) => setChannels({ ...channels, inapp: v })} label="Notification interne" />
              <Toggle checked={channels.browser} onChange={(v) => setChannels({ ...channels, browser: v })} label="Notification navigateur" />
              <Toggle checked={channels.email} onChange={(v) => setChannels({ ...channels, email: v })} label="E-mail (nécessite Supabase)" />
              <Toggle checked={channels.telegram} onChange={(v) => setChannels({ ...channels, telegram: v })} label="Telegram (facultatif)" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  addAlert({
                    assetId,
                    kind,
                    threshold: Number(threshold),
                    active: true,
                    cooldownMin: cooldown,
                    channels,
                  });
                  setShowForm(false);
                }}
              >
                Créer l’alerte
              </Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Annuler</Button>
            </div>
            <p className="text-[11px] text-ink-faint">
              Les canaux e-mail et Telegram nécessitent une configuration (Supabase / webhook). Sans configuration, ils
              n’envoient rien et l’application vous le signale honnêtement.
            </p>
          </CardBody>
        </Card>
      ) : null}

      {alerts.length === 0 ? (
        <EmptyState
          title="Aucune alerte"
          hint="Créez une alerte pour être informé d’un seuil de prix, d’une variation, d’une volatilité, d’un niveau de RSI ou d’un signal technique."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {alerts.map((a) => {
            const asset = ASSET_MAP[a.assetId];
            const analysis = analyses[a.assetId];
            const last = a.history[0];
            return (
              <Card key={a.id} className={cx(!a.active && 'opacity-60')}>
                <CardHeader
                  title={
                    <span className="flex items-center gap-2">
                      {asset?.symbol} · {KIND_LABEL[a.kind]} {a.threshold} {KIND_UNIT[a.kind]}
                    </span>
                  }
                  subtitle={`Créée ${timeAgo(a.createdAt)} · répit ${a.cooldownMin} min`}
                  action={
                    <div className="flex items-center gap-2">
                      <Toggle checked={a.active} onChange={(v) => updateAlert(a.id, { active: v })} label={a.active ? 'Active' : 'En pause'} />
                      <Button variant="ghost" size="sm" onClick={() => deleteAlert(a.id)}>
                        <Icon name="close" width={14} height={14} />
                      </Button>
                    </div>
                  }
                />
                <CardBody>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(a.channels).map(([k, v]) => (
                      <Badge key={k} tone={v ? 'brand' : 'neutral'}>
                        {k === 'inapp' ? 'Interne' : k === 'browser' ? 'Navigateur' : k === 'email' ? 'E-mail' : 'Telegram'}
                      </Badge>
                    ))}
                  </div>
                  {analysis ? (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                      <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink-faint">Prix</div><div className="tabular-nums text-ink">{fmtPrice(analysis.price)} €</div></div>
                      <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink-faint">24 h</div><div className={cx('tabular-nums', (analysis.change1d ?? 0) >= 0 ? 'text-up' : 'text-down')}>{fmtPct(analysis.change1d ?? 0, 1, true)}</div></div>
                      <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink-faint">RSI</div><div className="tabular-nums text-ink">{analysis.rsi14?.toFixed(0) ?? '—'}</div></div>
                      <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink-faint">Risque</div><div className="text-ink">{RISK_LABEL[analysis.risk]}</div></div>
                    </div>
                  ) : null}
                  <div className="mt-3 border-t border-line pt-3">
                    <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                      Historique des déclenchements ({a.history.length})
                    </div>
                    {last ? (
                      <div className="space-y-1 text-[11px] text-ink-muted">
                        {a.history.slice(0, 5).map((h, i) => (
                          <div key={i} className="flex justify-between gap-3">
                            <span>{h.message}</span>
                            <span className="shrink-0 text-ink-faint">{fmtDateTime(h.ts)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-ink-faint">Jamais déclenchée.</div>
                    )}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-ink-faint">
        Les alertes sont évaluées sur les données chargées. En mode démonstration, elles utilisent des données simulées et
        n'ont donc aucune valeur réelle. Aucune alerte ne constitue un conseil d'achat ou de vente.
      </p>
    </div>
  );
}
