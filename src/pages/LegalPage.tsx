import { useParams } from 'react-router-dom';
import { Card, CardBody, CardHeader, Badge } from '../components/ui';

interface Doc {
  title: string;
  updated: string;
  sections: { h: string; body: string[] }[];
}

const DOCS: Record<string, Doc> = {
  mentions: {
    title: 'Mentions légales',
    updated: '28 décembre 2026',
    sections: [
      {
        h: 'Éditeur du site',
        body: [
          'InvestPilot — plateforme d’analyse et de simulation financière à visée éducative.',
          'Éditeur : l’équipe InvestPilot (compte GitHub liza-bsa).',
          'Contact : via le dépôt public du projet (Issues GitHub).',
          'Directeur de la publication : l’éditeur.',
        ],
      },
      {
        h: 'Hébergement',
        body: [
          'Le site est une application web statique/serverless. Les données de marché proviennent d’API tierces publiques (CoinGecko, Yahoo Finance, Stooq).',
          'Aucune donnée financière n’est fournie, garantie ou validée par InvestPilot.',
        ],
      },
      {
        h: 'Qualité de l’information',
        body: [
          'InvestPilot s’efforce d’afficher des données exactes et datées, mais ne garantit ni l’exactitude, ni l’exhaustivité, ni la disponibilité continue des cours.',
          'Lorsqu’une source est indisponible, une donnée de démonstration est affichée et signalée comme telle.',
        ],
      },
      {
        h: 'Propriété intellectuelle',
        body: [
          'L’interface, le code, les textes et la charte graphique d’InvestPilot sont protégés. Toute reproduction sans autorisation est interdite.',
          'Les marques, logos et noms d’actifs cités appartiennent à leurs détenteurs respectifs.',
        ],
      },
    ],
  },
  cgu: {
    title: 'Conditions générales d’utilisation',
    updated: '28 décembre 2026',
    sections: [
      {
        h: 'Objet',
        body: [
          'Les présentes conditions régissent l’accès et l’utilisation d’InvestPilot, outil d’analyse, d’information et de simulation financière.',
          'En créant un compte, vous acceptez sans réserve les présentes conditions.',
        ],
      },
      {
        h: 'Absence de conseil en investissement',
        body: [
          'InvestPilot ne fournit ni conseil en investissement, ni recommandation personnalisée, ni service de courtage, ni gestion de portefeuille.',
          'Les contenus (articles, assistant, signaux, probabilités) sont fournis à titre purement pédagogique et ne doivent pas être interprétés comme des conseils.',
        ],
      },
      {
        h: 'Aucun argent réel',
        body: [
          'Le portefeuille proposé est strictement virtuel : aucun dépôt, aucun retrait, aucun ordre, aucun transfert n’est possible.',
          'Aucune promesse de rendement, de gain ou de récupération du capital n’est faite.',
        ],
      },
      {
        h: 'Responsabilité',
        body: [
          'Les outils statistiques reposent sur des données historiques et des hypothèses explicites (voir Méthodologie). Leurs résultats peuvent se révéler inexacts.',
          'InvestPilot ne saurait être tenu responsable des pertes subies sur les marchés réels, ni des décisions prises sur la base des informations affichées.',
          'L’utilisateur est seul responsable de l’usage qu’il fait du service et de ses décisions d’investissement.',
        ],
      },
      {
        h: 'Comptes et sécurité',
        body: [
          'Vous êtes responsable de la confidentialité de vos identifiants.',
          'Le mode de démonstration local n’offre pas les garanties d’un backend de production ; ne l’utilisez pas avec un mot de passe sensible.',
        ],
      },
      {
        h: 'Données personnelles',
        body: [
          'Le traitement des données personnelles est décrit dans la Politique de confidentialité.',
        ],
      },
    ],
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    updated: '28 décembre 2026',
    sections: [
      {
        h: 'Données collectées',
        body: [
          'Compte : adresse e-mail, nom affiché, mot de passe (haché), préférence de niveau, marchés suivis, mode d’interface, devise, préférences de notification.',
          'Données d’usage locales : portefeuille virtuel, transactions fictives, favoris, alertes, progression d’apprentissage. Elles sont stockées dans votre navigateur (localStorage) et ne sont pas envoyées à des tiers.',
        ],
      },
      {
        h: 'Données de marché',
        body: [
          'Les cours, indicateurs et probabilités sont calculés à partir de sources publiques et ne constituent pas des données personnelles.',
        ],
      },
      {
        h: 'Cookies et stockage',
        body: [
          'Cookies strictement nécessaires : session, préférences, consentement. Aucun cookie publicitaire n’est déposé sans consentement.',
          'Mesure d’audience : uniquement si vous l’acceptez, de manière anonymisée.',
        ],
      },
      {
        h: 'Base légale et destinataires',
        body: [
          'Traitement nécessaire à l’exécution du contrat (fonctionnement du compte) et à notre intérêt légitime (amélioration du service, sécurité).',
          'Aucune vente de données. Prestataires techniques : hébergement, Supabase (si configuré), API de marché.',
        ],
      },
      {
        h: 'Durées de conservation',
        body: [
          'Compte : toute la durée de vie du compte, puis suppression sur demande.',
          'Données locales : conservées jusqu’à suppression par l’utilisateur (bouton prévu dans le profil).',
        ],
      },
      {
        h: 'Vos droits (RGPD)',
        body: [
          'Accès, rectification, effacement, opposition, portabilité, limitation. Exercez vos droits en nous contactant via le dépôt GitHub du projet.',
          'Vous pouvez introduire une réclamation auprès de l’autorité de protection des données de votre pays (CNIL en France).',
        ],
      },
    ],
  },
  risques: {
    title: 'Avertissement sur les risques',
    updated: '28 décembre 2026',
    sections: [
      {
        h: 'Risque de perte en capital',
        body: [
          'Investir sur les marchés financiers comporte un risque de perte en capital, pouvant aller jusqu’à la perte totale, notamment sur les cryptomonnaies.',
          'Les performances passées ne préjugent pas des performances futures.',
        ],
      },
      {
        h: 'Volatilité et drawdown',
        body: [
          'Un actif volatile peut connaître des variations brutales. Un drawdown de 50 % nécessite une hausse de 100 % pour être comblé.',
          'La volatilité passée n’est pas un indicateur fiable de la volatilité future.',
        ],
      },
      {
        h: 'Limites des modèles',
        body: [
          'Les probabilités affichées sont des estimations statistiques fondées sur des hypothèses (stationnarité, volatilité constante, absence de sauts). Elles ne sont ni des prévisions ni des garanties.',
          'Les événements extrêmes (krachs, crises, faillites) sont par nature difficiles à modéliser.',
        ],
      },
      {
        h: 'Risques spécifiques aux cryptomonnaies',
        body: [
          'Volatilité extrême, risque technologique, risque réglementaire, risque de plateforme, absence de revenu intrinsèque pour la plupart des actifs.',
        ],
      },
      {
        h: 'Frais et fiscalité',
        body: [
          'Les frais de transaction, le spread et la fiscalité réduisent la performance réelle. Renseignez-vous sur la fiscalité applicable dans votre pays.',
        ],
      },
      {
        h: 'Recommandation',
        body: [
          'Avant toute décision, consultez un professionnel agréé (conseiller en investissements financiers, banquier, conseiller fiscal) et lisez la documentation officielle des produits (DIC, prospectus, fiche technique).',
        ],
      },
    ],
  },
};

export function LegalPage() {
  const { doc = 'mentions' } = useParams();
  const data = DOCS[doc] ?? DOCS.mentions;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Badge tone="brand">Documentation légale</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-ink">{data.title}</h1>
        <p className="mt-1 text-xs text-ink-faint">Dernière mise à jour : {data.updated}</p>
      </div>
      <Card>
        <CardBody>
          <div className="space-y-6">
            {data.sections.map((s) => (
              <section key={s.h}>
                <h2 className="text-sm font-semibold text-ink">{s.h}</h2>
                <div className="mt-2 space-y-2">
                  {s.body.map((p, i) => (
                    <p key={i} className="text-sm leading-relaxed text-ink-muted">{p}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title="Autres documents" />
        <CardBody className="flex flex-wrap gap-2">
          {Object.entries(DOCS).map(([key, d]) => (
            <a key={key} href={`/legal/${key}`} className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-brand/40 hover:text-ink">
              {d.title}
            </a>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
