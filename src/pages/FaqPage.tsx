import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardBody, CardHeader } from '../components/ui';
import { cx } from '../lib/format';

const ITEMS = [
  { q: 'InvestPilot est-il un courtier ?', a: "Non. Aucun ordre n'est transmis, aucun titre n'est détenu, aucun argent réel ne transite. Le portefeuille est une simulation." },
  { q: 'Les probabilités sont-elles fiables ?', a: "Ce sont des estimations statistiques calculées sur des rendements historiques, avec des hypothèses explicites (stationnarité, volatilité constante). Elles sont accompagnées d'un niveau de confiance, des limites du modèle et d'un taux de réussite observé sur une période de test." },
  { q: 'Pourquoi certains horizons affichent-ils « données insuffisantes » ?', a: "Parce que les données disponibles sont quotidiennes ou horaires. Pour un horizon de 10 minutes, aucune estimation honnête n'est possible à cette échelle : l'application refuse de calculer plutôt que d'afficher un chiffre trompeur." },
  { q: 'D’où viennent les cours ?', a: "D'API publiques gratuites. Si l'API est inaccessible, l'application affiche des données de démonstration clairement identifiées par un bandeau permanent et un badge DÉMO." },
  { q: 'Que signifie le badge DÉMO ?', a: "Les prix, variations, volumes et probabilités affichés sont simulés à des fins pédagogiques. Ils ne doivent jamais être utilisés pour une décision réelle." },
  { q: 'Mes données sont-elles protégées ?', a: "En mode Supabase, les identifiants sont gérés par Supabase Auth (hachage, sessions, OAuth). En mode démo, tout reste dans votre navigateur. Aucune clé secrète n'est exposée côté client." },
  { q: 'Puis-je investir de l’argent réel ?', a: "Non. InvestPilot ne propose aucun service de courtage, de paiement ou de conservation de titres. Pour investir, rapprochez-vous d'un intermédiaire financier agréé." },
  { q: 'Comment supprimer mon compte ?', a: "En mode démo : depuis la page Profil, zone de gestion. En mode Supabase : la suppression du compte supprime les données associées conformément à notre politique de confidentialité." },
  { q: 'Proposez-vous un accompagnement personnalisé ?', a: "Non. L'assistant et les parcours sont génériques et pédagogiques. Ils ne constituent pas un conseil personnalisé, qui relève d'un professionnel agréé." },
  { q: 'Comment signaler une donnée incohérente ?', a: "Consultez la page Méthodologie pour comprendre les sources et les limites, puis vérifiez la date de dernière mise à jour affichée sur les graphiques." },
];

export function FaqPage() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-semibold text-ink">Questions fréquentes</h1>
        <p className="mt-2 text-sm text-ink-muted">Réponses claires, sans jargon inutile.</p>
      </div>
      <Card>
        <CardBody>
          <div className="divide-y divide-line">
            {ITEMS.map((it, i) => (
              <div key={i}>
                <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium text-ink hover:text-brand-soft">
                  {it.q}
                  <span className={cx('text-ink-faint transition-transform', open === i ? 'rotate-45' : '')}>+</span>
                </button>
                {open === i ? <p className="pb-4 text-sm leading-relaxed text-ink-muted">{it.a}</p> : null}
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
      <p className="text-center text-sm text-ink-muted">
        Une autre question ? <Link to="/assistant" className="link-brand">Demandez à l’assistant</Link> ou consultez la{' '}
        <Link to="/methodologie" className="link-brand">méthodologie</Link>.
      </p>
    </div>
  );
}
