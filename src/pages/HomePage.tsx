import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMarket } from '../data/market-context';
import { ASSET_MAP, ASSETS } from '../config/assets';
import { analyseAsset } from '../lib/scanner';
import { fmtEUR, fmtPct, fmtPrice, cx } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { PriceChart } from '../components/charts';
import { useStore } from '../store/useStore';

const faqItems = [
  {
    q: 'InvestPilot est-il un courtier ou une banque ?',
    a: "Non. InvestPilot est une plateforme d'analyse et de simulation. Nous ne proposons aucun produit d'investissement, nous ne traitons aucun ordre et nous ne manipulons aucun argent réel. Le portefeuille est virtuel.",
  },
  {
    q: 'Les probabilités du simulateur sont-elles des prévisions ?',
    a: "Non. Ce sont des estimations statistiques calculées à partir de rendements historiques, selon une méthodologie documentée (page Méthodologie). Elles ne garantissent aucun résultat et ne doivent pas être interprétées comme une prévision.",
  },
  {
    q: 'D’où viennent les données de marché ?',
    a: "Les cours sont récupérés auprès d'API publiques gratuites. Si une source est indisponible, l'application bascule en mode démonstration et l'indique de façon permanente par un bandeau visible.",
  },
  {
    q: 'Qui peut utiliser InvestPilot ?',
    a: "Tout public, débutant ou expérimenté. Le mode accompagnement propose des parcours pédagogiques ; le mode express donne un accès direct aux données, graphiques et signaux.",
  },
  {
    q: 'Le service est-il payant ?',
    a: "Le plan Découverte est gratuit et inclut le portefeuille virtuel, le simulateur, les alertes internes et les parcours d'apprentissage. Des plans payants ajoutent des fonctionnalités avancées (voir Tarifs).",
  },
  {
    q: 'Mes données personnelles sont-elles vendues ?',
    a: "Non. Elles servent uniquement au fonctionnement du compte et ne sont ni vendues ni partagées à des tiers à des fins commerciales. Voir la page Confidentialité.",
  },
];

function Accordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-night-850/60">
      {items.map((it, i) => (
        <div key={i}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-ink hover:bg-night-800"
          >
            <span>{it.q}</span>
            <span className={cx('text-ink-faint transition-transform', open === i ? 'rotate-45' : '')}>+</span>
          </button>
          {open === i ? <p className="px-5 pb-5 text-sm leading-relaxed text-ink-muted">{it.a}</p> : null}
        </div>
      ))}
    </div>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <Card className="p-5 transition-colors hover:border-brand/30">
      <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-brand/12 text-brand-soft">
        <Icon name={icon} width={20} height={20} />
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{text}</p>
    </Card>
  );
}

export function HomePage() {
  const { snapshot, loading } = useMarket();
  const navigate = useNavigate();
  const user = useStore((s) => s.user);

  const analyses = useMemo(
    () => (snapshot ? snapshot.assets.map(analyseAsset) : []),
    [snapshot],
  );
  const featured = useMemo(() => analyses.slice(0, 6), [analyses]);
  const btc = snapshot?.assets.find((a) => a.asset.id === 'btc');
  const btcCandles = useMemo(() => {
    if (!btc) return [];
    if (btc.candles.length) return btc.candles.slice(-180);
    // Repli visuel en mode « ligne » : les clôtures seules ne sont pas des OHLC inventés.
    return btc.daily.slice(-180).map((p) => ({ t: p.t, o: p.c, h: p.c, l: p.c, c: p.c, v: 0 }));
  }, [btc]);
  const positive = analyses.filter((a) => (a.change1d ?? 0) > 0).length;
  const negative = analyses.length - positive;

  return (
    <div className="space-y-20 pb-8">
      {/* ------------------------------ Hero ------------------------------ */}
      <section className="relative overflow-hidden pt-6">
        <div className="pointer-events-none absolute inset-x-0 -top-40 h-96 bg-[radial-gradient(ellipse_at_top,rgba(61,123,255,0.14),transparent_60%)]" />
        <div className="relative mx-auto max-w-4xl text-center">
          <Badge tone="brand" className="mx-auto">
            <Icon name="shield" width={12} height={12} />
            Plateforme d’analyse — aucun argent réel
          </Badge>
          <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-6xl">
            Invest smarter.
            <br />
            <span className="text-brand-soft">Understand every move.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-ink-muted sm:text-lg">
            InvestPilot rend les marchés financiers lisibles : cours en direct, analyse statistique, simulateur de
            probabilités, scanner de signaux et portefeuille virtuel. Pour les débutants qui veulent comprendre, et pour
            les expérimentés qui veulent aller vite.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" onClick={() => navigate(user ? '/profil' : '/inscription')}>
              Commencer gratuitement <Icon name="arrowRight" width={16} height={16} />
            </Button>
            <Button size="lg" variant="secondary" onClick={() => navigate('/marches')}>
              Explorer les marchés
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[11px] text-ink-faint">
            <span className="inline-flex items-center gap-1.5"><Icon name="check" width={13} height={13} /> Sans carte bancaire</span>
            <span className="inline-flex items-center gap-1.5"><Icon name="check" width={13} height={13} /> Données sourcées et datées</span>
            <span className="inline-flex items-center gap-1.5"><Icon name="check" width={13} height={13} /> Aucun conseil en investissement</span>
          </div>
        </div>
      </section>

      {/* ---------------------------- Ticker ------------------------------ */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink-soft">Aperçu des marchés</h2>
          <span className="text-[11px] text-ink-faint">
            {loading ? 'Chargement…' : snapshot?.status === 'live' ? 'Données en direct' : 'Mode démonstration'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {featured.map((a) => {
            const asset = ASSET_MAP[a.assetId];
            return (
              <Link key={a.assetId} to={`/actif/${a.assetId}`}>
                <Card className="h-full px-4 py-3 transition-colors hover:border-brand/30">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-ink-soft">{asset?.symbol}</span>
                    <span
                      className={cx(
                        'text-[11px] font-medium tabular-nums',
                        (a.change1d ?? 0) >= 0 ? 'text-up' : 'text-down',
                      )}
                    >
                      {fmtPct(a.change1d ?? 0, 2, true)}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold tabular-nums text-ink">{fmtPrice(a.price)}</div>
                  <div className="text-[10px] text-ink-faint">{asset?.name}</div>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ------------------------- Tableau de bord ------------------------ */}
      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold text-ink">Un tableau de bord, pas une landing page</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Chaque indicateur est calculé sur les données chargées, avec sa date et sa source.
            </p>
          </div>
          <Link to="/marches" className="hidden sm:block">
            <Button variant="outline" size="sm">Tout voir <Icon name="arrowRight" width={14} height={14} /></Button>
          </Link>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Bitcoin (BTC/EUR)"
              subtitle={btc ? `Volatilité annualisée estimée : ${fmtPct(btc.quote ? analyses.find((a) => a.assetId === 'btc')?.volatilityAnnual ?? 0 : 0, 1)}` : undefined}
              action={<Badge tone={(analyses.find((a) => a.assetId === 'btc')?.change1d ?? 0) >= 0 ? 'up' : 'down'}>{fmtPct(analyses.find((a) => a.assetId === 'btc')?.change1d ?? 0, 2, true)}</Badge>}
            />
            <CardBody>
              {btcCandles.length ? <PriceChart candles={btcCandles} height={260} /> : <div className="h-[260px] rounded-xl bg-night-800" />}
            </CardBody>
          </Card>
          <div className="space-y-4">
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs text-ink-muted"><Icon name="spark" width={14} height={14} /> Signaux détectés</div>
              <div className="mt-3 space-y-2">
                {analyses.slice(0, 4).map((a) => (
                  <div key={a.assetId} className="flex items-center justify-between text-sm">
                    <span className="text-ink-soft">{ASSET_MAP[a.assetId]?.symbol}</span>
                    <span className="flex gap-1">
                      {a.signals.slice(0, 2).map((s) => (
                        <Badge key={s.code} tone={s.code.includes('up') || s.code === 'oversold' ? 'up' : s.code.includes('down') || s.code === 'overbought' ? 'down' : 'neutral'}>
                          {s.label.split(' ')[0]}
                        </Badge>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
              <Link to="/scanner" className="mt-4 block"><Button variant="outline" size="sm" className="w-full">Ouvrir le scanner</Button></Link>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 text-xs text-ink-muted"><Icon name="target" width={14} height={14} /> Marché aujourd'hui</div>
              <div className="mt-3 flex items-center gap-4">
                <div>
                  <div className="text-2xl font-semibold text-up">{positive}</div>
                  <div className="text-[11px] text-ink-faint">en hausse</div>
                </div>
                <div className="h-8 w-px bg-line" />
                <div>
                  <div className="text-2xl font-semibold text-down">{negative}</div>
                  <div className="text-[11px] text-ink-faint">en baisse</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* --------------------------- Fonctionnalités ---------------------- */}
      <section>
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Un système de design, pas un modèle générique</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Une interface sombre et lisible, des graphiques financiers précis, des animations discrètes et aucune
            fonctionnalité décorative : chaque bouton fait quelque chose.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Feature icon="simulator" title="Simulateur de probabilités" text="Estimez la probabilité d’atteindre un objectif ou de subir une perte, à partir de rendements historiques réels et d’un modèle documenté." />
          <Feature icon="scanner" title="Market scanner" text="Détection de tendances, de momentum, de cassures, de surachat/survente et de volumes inhabituels, avec une explication par signal." />
          <Feature icon="portfolio" title="Portefeuille virtuel" text="10 000 € de capital fictif, achats/ventes horodatés, prix moyen d’achat, performance et répartition. Aucun argent réel." />
          <Feature icon="bell" title="Alertes configurables" text="Prix, variation, volatilité, indicateur ou signal technique. Canaux interne, navigateur, e-mail et Telegram." />
          <Feature icon="assistant" title="Assistant pédagogique" text="Explique les mouvements, les indicateurs et les risques dans un langage adapté à votre niveau. Aucune promesse de gain." />
          <Feature icon="learn" title="Parcours progressifs" text="Apprendre la bourse, les actions, les ETF, les cryptomonnaies, la volatilité, les frais et la diversification avec des exercices." />
        </div>
      </section>

      {/* ------------------------- Simulateur ----------------------------- */}
      <section className="grid items-center gap-8 lg:grid-cols-2">
        <div>
          <Badge tone="brand">Simulateur intelligent</Badge>
          <h2 className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">« Si j’investis 10 € maintenant, quelle est la probabilité de gagner 1 € en 10 minutes ? »</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Le simulateur répond à cette question par un calcul statistique explicite, pas par une intuition. Il estime la
            probabilité d’atteindre votre objectif, la probabilité de perte, la volatilité, les frais et l’incertitude —
            puis compare le résultat au taux de réussite observé sur la période de test.
          </p>
          <ol className="mt-6 space-y-4">
            {[
              ['1. Sélection', 'Choisissez un actif, un montant, une durée et un objectif.'],
              ['2. Calcul', 'Des milliers de trajectoires sont simulées à partir des rendements historiques.'],
              ['3. Résultat', 'Probabilités, gain/perte attendus, intervalle de confiance et risques.'],
              ['4. Recul', 'La méthode et ses limites sont affichées à côté du résultat.'],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-4">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand/12 text-xs font-semibold text-brand-soft">{t.split('.')[0]}</span>
                <div>
                  <div className="text-sm font-medium text-ink">{t.split('. ')[1]}</div>
                  <div className="text-xs text-ink-muted">{d}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => navigate('/simulateur')}>Tester le simulateur</Button>
            <Button variant="ghost" onClick={() => navigate('/methodologie')}>Lire la méthodologie</Button>
          </div>
        </div>
        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink">Exemple de résultat</span>
            <Badge tone="neutral">Illustration — valeurs fictives</Badge>
          </div>
          <div className="space-y-4">
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-muted">Probabilité d’atteindre +1 €</span><span className="font-semibold text-up">38,4 %</span></div>
              <div className="h-2 rounded-full bg-night-600"><div className="h-2 w-[38%] rounded-full bg-up" /></div>
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-muted">Probabilité de perdre</span><span className="font-semibold text-down">57,1 %</span></div>
              <div className="h-2 rounded-full bg-night-600"><div className="h-2 w-[57%] rounded-full bg-down" /></div>
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-muted">Gain potentiel médian</span><span className="font-semibold text-ink">+0,42 €</span></div>
              <div className="h-2 rounded-full bg-night-600"><div className="h-2 w-[24%] rounded-full bg-brand" /></div>
            </div>
            <div>
              <div className="mb-1.5 flex justify-between text-xs"><span className="text-ink-muted">Perte potentielle (95 %)</span><span className="font-semibold text-ink">−1,87 €</span></div>
              <div className="h-2 rounded-full bg-night-600"><div className="h-2 w-[32%] rounded-full bg-warn" /></div>
            </div>
          </div>
          <div className="mt-5 rounded-xl border border-warn/30 bg-warn/10 p-3 text-[11px] leading-relaxed text-warn">
            Les valeurs ci-dessus sont des illustrations. Le simulateur affiche uniquement des résultats calculés à partir
            des données réellement chargées, avec leur date et leur niveau de confiance.
          </div>
        </Card>
      </section>

      {/* ----------------------------- Modes ------------------------------ */}
      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="border-brand/25 p-6">
          <Badge tone="brand">Mode express</Badge>
          <h3 className="mt-3 text-lg font-semibold text-ink">Pour ceux qui connaissent déjà les marchés</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Accès immédiat aux marchés, aux actifs les plus suivis, à la volatilité, aux tendances, aux opportunités
            détectées, aux graphiques, aux alertes et au simulateur rapide. Aucun parcours pédagogique imposé.
          </p>
          <Button className="mt-5" variant="outline" onClick={() => navigate('/marches')}>Ouvrir le mode express</Button>
        </Card>
        <Card className="p-6">
          <Badge tone="up">Mode accompagnement</Badge>
          <h3 className="mt-3 text-lg font-semibold text-ink">Pour les débutants</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Un assistant explique pas à pas la bourse, les actions, les ETF, les cryptomonnaies, la volatilité, le risque,
            les frais et la diversification, avec des parcours interactifs et des exercices. Désactivable à tout moment.
          </p>
          <Button className="mt-5" variant="outline" onClick={() => navigate('/apprendre')}>Commencer le parcours</Button>
        </Card>
      </section>

      {/* ---------------------------- Tarifs ------------------------------ */}
      <section>
        <div className="mx-auto mb-8 max-w-2xl text-center">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Tarification transparente</h2>
          <p className="mt-2 text-sm text-ink-muted">Commencez gratuitement. Aucune carte bancaire demandée.</p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { name: 'Découverte', price: '0 €', period: 'pour toujours', features: ['Portefeuille virtuel 10 000 €', 'Simulateur de probabilités', 'Alertes internes + navigateur', 'Parcours d’apprentissage', 'Données en direct (selon disponibilité)'], cta: 'Commencer', highlight: false },
            { name: 'Pro', price: '12 €', period: '/ mois', features: ['Tout le plan Découverte', 'Scanner complet + signaux historiques', 'Alertes e-mail et Telegram', 'Exports et historiques étendus', 'Comparaisons multi-actifs', 'Support prioritaire'], cta: 'Essayer 14 jours', highlight: true },
            { name: 'Équipe', price: 'Sur mesure', period: '', features: ['Comptes multiples', 'Espaces de travail partagés', 'Sources de données dédiées', 'Accompagnement sur site'], cta: 'Nous contacter', highlight: false },
          ].map((p) => (
            <Card key={p.name} className={cx('p-6', p.highlight && 'border-brand/40 shadow-glow')}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">{p.name}</h3>
                {p.highlight ? <Badge tone="brand">Recommandé</Badge> : null}
              </div>
              <div className="mt-4 flex items-end gap-1.5">
                <span className="text-3xl font-semibold text-ink">{p.price}</span>
                <span className="pb-1 text-xs text-ink-muted">{p.period}</span>
              </div>
              <ul className="mt-5 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2 text-xs text-ink-muted">
                    <Icon name="check" width={14} height={14} className="mt-0.5 shrink-0 text-up" /> {f}
                  </li>
                ))}
              </ul>
              <Button className="mt-6 w-full" variant={p.highlight ? 'primary' : 'secondary'} onClick={() => navigate('/inscription')}>
                {p.cta}
              </Button>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-center text-[11px] text-ink-faint">
          Les plans payants seront activés après mise en place d’un moyen de paiement. Le plan gratuit reste complet pour
          l’apprentissage.
        </p>
      </section>

      {/* ----------------------------- FAQ -------------------------------- */}
      <section className="mx-auto max-w-3xl">
        <h2 className="mb-6 text-center text-2xl font-semibold text-ink sm:text-3xl">Questions fréquentes</h2>
        <Accordion items={faqItems} />
      </section>

      {/* ---------------------------- Risques ----------------------------- */}
      <section className="rounded-2xl border border-warn/30 bg-warn/8 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warn/15 text-warn">
            <Icon name="warning" width={20} height={20} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-ink">Avertissement important sur les risques</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Investir comporte un risque de perte en capital, y compris pour les actifs réputés les plus stables. Les
              performances passées ne préjugent pas des performances futures. Les probabilités affichées par le simulateur
              sont des estimations statistiques, pas des garanties ni des prévisions.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              InvestPilot ne fournit ni conseil en investissement, ni recommandation personnalisée, ni service de
              courtage. Avant toute décision, consultez un professionnel agréé (conseiller en investissements financiers,
              banquier privé) et lisez la documentation officielle des produits concernés (DIC, prospectus).
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="outline" size="sm" onClick={() => navigate('/legal/risques')}>Lire l’avertissement complet</Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/methodologie')}>Comprendre le modèle</Button>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------- CTA ------------------------------- */}
      <section className="rounded-2xl border border-brand/25 bg-gradient-to-br from-brand/12 to-transparent p-10 text-center">
        <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Comprendre avant d’investir.</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-ink-muted">
          Créez un compte gratuit, choisissez votre niveau et votre mode, et explorez le simulateur sans rien risquer.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={() => navigate(user ? '/profil' : '/inscription')}>Commencer gratuitement</Button>
          <Button size="lg" variant="secondary" onClick={() => navigate('/simulateur')}>Simuler un investissement</Button>
        </div>
      </section>
    </div>
  );
}

export { ASSETS };
