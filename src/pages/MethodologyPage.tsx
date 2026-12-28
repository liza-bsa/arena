import { Card, CardBody, CardHeader, Badge } from '../components/ui';
import { Icon } from '../components/Icon';

export function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Badge tone="brand">Transparence</Badge>
        <h1 className="mt-3 text-3xl font-semibold text-ink">Méthodologie du simulateur</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Cette page documente précisément comment sont calculées les probabilités, leurs hypothèses, leurs limites et les
          contrôles effectués. Aucun résultat n'est présenté sans son niveau de confiance.
        </p>
      </div>

      <Card>
        <CardHeader title="1. Données utilisées" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            Les séries de cours sont récupérées auprès de sources publiques gratuites : CoinGecko pour les cryptomonnaies,
            Yahoo Finance (avec repli Stooq) pour les actions, ETF et indices. Chaque valeur affichée est accompagnée de
            sa date de dernière mise à jour.
          </p>
          <p>
            <strong className="text-ink-soft">Granularité.</strong> Les cryptomonnaies disposent de données horaires (et
            quotidiennes) ; les actions, ETF et indices de données quotidiennes. La granularité conditionne les horizons
            simulables.
          </p>
          <p>
            <strong className="text-ink-soft">Mode démonstration.</strong> Si une source est inaccessible, l'actif bascule
            sur une série simulée déterministe, clairement identifiée par un bandeau. Les résultats calculés sur ces séries
            sont invalides pour une utilisation réelle et l'interface le rappelle.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="2. Modèle statistique" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            On calcule les rendements logarithmiques <code className="rounded bg-night-700 px-1.5 py-0.5 text-[12px] text-ink-soft">r(t) = ln(P(t) / P(t−1))</code>.
            Deux méthodes sont combinées :
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong className="text-ink-soft">Bootstrap historique.</strong> On rééchantillonne avec remise les rendements
              passés sur l'horizon visé. Cette méthode conserve la forme empirique de la distribution (asymétrie, queues
              épaisses) sans supposer une loi normale.
            </li>
            <li>
              <strong className="text-ink-soft">Marche aléatoire (GBM).</strong> On simule{' '}
              <code className="rounded bg-night-700 px-1.5 py-0.5 text-[12px] text-ink-soft">ln P(t+1) = ln P(t) + μ + σ·ε</code>{' '}
              avec ε une variable normale, μ la dérive et σ l'écart-type des rendements de calibration.
            </li>
          </ul>
          <p>
            Les deux méthodes sont exécutées à parts égales (ou séparément si vous choisissez une seule méthode), avec un
            générateur pseudo-aléatoire à graine fixe : les résultats sont reproductibles.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="3. Calibration et évaluation hors échantillon" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            La série de rendements est scindée : <strong className="text-ink-soft">75 % pour la calibration</strong> (μ, σ){' '}
            et <strong className="text-ink-soft">25 % pour le test</strong>, qui n'est jamais utilisé pour estimer les
            paramètres. Le <strong className="text-ink-soft">taux de réussite observé</strong> sur la période de test est
            affiché à côté de la probabilité simulée : il mesure la fréquence empirique d'atteinte de l'objectif sur les
            fenêtres de test.
          </p>
          <p>
            Ce protocole vise à éviter le surapprentissage : un modèle calibré et évalué sur les mêmes données produit des
            probabilités systématiquement trop optimistes.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="4. Frais, spread et horizon" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            Les frais (en %) et le spread (en points de base) sont déduits à chaque pas de simulation. Ils sont affichés
            séparément pour que l'utilisateur mesure leur impact sur la probabilité de gain.
          </p>
          <p>
            <strong className="text-ink-soft">Horizon minimal.</strong> Si l'horizon demandé est inférieur à la granularité
            des données (par exemple 10 minutes avec des données quotidiennes), le simulateur refuse de calculer. Une
            probabilité à cette échelle serait une illusion de précision.
          </p>
          <p>
            <strong className="text-ink-soft">Horizon long.</strong> Au-delà d'un an, la stationnarité des rendements est une
            hypothèse forte : un avertissement est affiché et le niveau de confiance est dégradé.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="5. Indicateurs techniques" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            Le scanner et les fiches actifs calculent : RSI 14, MACD (12,26,9), moyennes mobiles 20/50, bandes de Bollinger
            (20,2), ATR 14, z-score du volume (20) et pivots locaux (ordre 5). Ce sont des indicateurs retardés, construits
            sur les clôtures ; ils ne prédisent pas l'avenir.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="6. Limites et avertissements" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <ul className="list-disc space-y-2 pl-5">
            <li>Les rendements passés ne préjugent pas des rendements futurs.</li>
            <li>Le modèle suppose une volatilité constante ; les marchés réels présentent des régimes, des sauts et des corrélations extrêmes (crash).</li>
            <li>Le bootstrap ne peut pas générer de événement absent de l'historique.</li>
            <li>Les cryptomonnaies ont une volatilité et des risques spécifiques (réglementation, liquidité, technologie).</li>
            <li>Aucune probabilité affichée ne constitue un conseil, une recommandation ou une garantie.</li>
          </ul>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="7. Évolutions prévues" />
        <CardBody className="space-y-3 text-sm leading-relaxed text-ink-muted">
          <p>
            L'architecture est prête pour des modèles plus sophistiqués : volatilité conditionnelle (GARCH), modèles de
            queue (EVT), apprentissage automatique sur caractéristiques de marché, et validation croisée temporelle. Tout
            nouveau modèle publiera sa méthodologie et ses résultats sur cette page avant d'être utilisé dans le simulateur.
          </p>
          <div className="flex items-start gap-3 rounded-xl border border-line bg-night-800/60 p-4">
            <Icon name="shield" width={18} height={18} className="mt-0.5 shrink-0 text-brand-soft" />
            <p className="text-xs leading-relaxed text-ink-muted">
              InvestPilot est un outil éducatif et d'analyse. Avant toute décision d'investissement, consultez un
              professionnel agréé et lisez la documentation officielle des produits concernés.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
