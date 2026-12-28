import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Badge, Button, Card, CardBody, CardHeader } from '../components/ui';
import { Icon } from '../components/Icon';
import { cx } from '../lib/format';

const PLANS = [
  {
    name: 'Découverte',
    price: '0 €',
    period: 'pour toujours',
    description: 'Pour comprendre et s’entraîner sans risque.',
    features: [
      'Portefeuille virtuel de 10 000 €',
      'Simulateur de probabilités (bootstrap + GBM)',
      'Alertes internes et navigateur',
      'Scanner de signaux techniques',
      'Parcours d’apprentissage complet',
      'Assistant pédagogique local',
    ],
    missing: ['Alertes e-mail / Telegram', 'Exports de données', 'Données haute fréquence'],
    highlight: false,
    cta: 'Commencer gratuitement',
  },
  {
    name: 'Pro',
    price: '12 €',
    period: '/ mois',
    description: 'Pour les investisseurs actifs qui veulent aller plus loin.',
    features: [
      'Tout le plan Découverte',
      'Alertes e-mail et Telegram',
      'Scanner complet + historique des signaux',
      'Comparaisons multi-actifs',
      'Exports CSV / JSON',
      'Données haute fréquence (selon fournisseur)',
      'Support prioritaire',
    ],
    missing: [],
    highlight: true,
    cta: 'Essayer 14 jours gratuitement',
  },
  {
    name: 'Équipe',
    price: 'Sur mesure',
    period: '',
    description: 'Pour les clubs, associations et professionnels.',
    features: ['Comptes multiples et rôles', 'Espaces de travail partagés', 'Sources de données dédiées', 'Accompagnement et formation'],
    missing: [],
    highlight: false,
    cta: 'Nous contacter',
  },
];

export function PricingPage() {
  const navigate = useNavigate();
  const user = useStore((s) => s.user);

  return (
    <div className="space-y-10">
      <div className="mx-auto max-w-2xl text-center">
        <Badge tone="brand" className="mx-auto">Tarification</Badge>
        <h1 className="mt-4 text-3xl font-semibold text-ink">Commencez gratuitement, évoluez quand vous voulez</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Le plan Découverte couvre l’essentiel de l’apprentissage et de l’analyse. Aucune carte bancaire n’est demandée à
          l’inscription.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {PLANS.map((p) => (
          <Card key={p.name} className={cx('flex flex-col p-6', p.highlight && 'border-brand/40 shadow-glow')}>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-ink">{p.name}</h2>
              {p.highlight ? <Badge tone="brand">Recommandé</Badge> : null}
            </div>
            <div className="mt-4 flex items-end gap-1.5">
              <span className="text-3xl font-semibold text-ink">{p.price}</span>
              <span className="pb-1 text-xs text-ink-muted">{p.period}</span>
            </div>
            <p className="mt-2 text-xs text-ink-muted">{p.description}</p>
            <ul className="mt-5 flex-1 space-y-2.5">
              {p.features.map((f) => (
                <li key={f} className="flex gap-2 text-xs text-ink-soft">
                  <Icon name="check" width={14} height={14} className="mt-0.5 shrink-0 text-up" /> {f}
                </li>
              ))}
              {p.missing.map((f) => (
                <li key={f} className="flex gap-2 text-xs text-ink-faint">
                  <Icon name="close" width={13} height={13} className="mt-0.5 shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <Button
              className="mt-6 w-full"
              variant={p.highlight ? 'primary' : 'secondary'}
              onClick={() => navigate(user ? '/profil' : '/inscription')}
            >
              {p.cta}
            </Button>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="Transparence sur la monétisation" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            InvestPilot ne vend pas de données personnelles et ne perçoit aucune commission sur des transactions : aucun
            argent réel ne transite par la plateforme. Les revenus proviennent uniquement des abonnements Pro et Équipe.
          </p>
          <p>
            Les plans payants seront activés après mise en place d’un moyen de paiement sécurisé. Aucune facturation
            n’est aujourd’hui effectuée : les boutons d’essai redirigent vers la création de compte gratuit.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
