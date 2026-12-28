# InvestPilot

> **Invest smarter. Understand every move.**

InvestPilot est une plateforme web d'**analyse et de simulation financière** à visée éducative : suivi des marchés
(actions, ETF, cryptomonnaies, indices), scanner de signaux techniques, simulateur de probabilités, portefeuille
virtuel, alertes et assistant pédagogique. L'interface est entièrement en français et l'architecture permet d'ajouter
d'autres langues.

> ⚠️ **Ce n'est pas un courtier.** Aucun ordre n'est transmis, aucun titre n'est détenu, aucun argent réel ne transite.
> Le portefeuille est virtuel. Les probabilités sont des estimations statistiques, pas des prévisions ni des garanties.

---

## 1. Démarrage rapide

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de production dans dist/
npm run preview    # sert dist/ sur http://localhost:4173
npm run typecheck  # vérification TypeScript
```

### Variables d'environnement

Copier `.env.example` vers `.env` :

- `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` : active l'authentification **Supabase** (e-mail + mot de passe,
  Google OAuth, récupération de mot de passe). La clé `anon` est publique par conception : elle ne permet d'accéder
  qu'aux ressources autorisées par les règles RLS. **Ne jamais exposer la clé `service_role`.**
- Sans configuration, l'application fonctionne en **mode démo local** : comptes créés dans le navigateur (mot de passe
  haché SHA-256 salé). Ce mode est signalé à l'utilisateur et ne prétend pas offrir une sécurité de production.

## 2. Données de marché

Les cours sont récupérés auprès de sources publiques gratuites :

| Type d'actif | Source | Granularité |
| --- | --- | --- |
| Cryptomonnaies | CoinGecko (API gratuite, sans clé) | horaire + quotidienne |
| Actions, ETF, indices | Yahoo Finance (repli : Stooq CSV) | quotidienne |

**Règle de transparence** : si une source est inaccessible (réseau, CORS, débit), l'actif bascule sur une série de
**démonstration déterministe**, clairement identifiée par un bandeau permanent « MODE DÉMONSTRATION » et un badge DÉMO.
Aucune donnée fictive n'est présentée comme réelle.

## 3. Simulateur de probabilités

Méthodes documentées dans [`src/lib/stats.ts`](src/lib/stats.ts) et sur la page **Méthodologie** :

- **Bootstrap historique** (rééchantillonnage des rendements observés) ;
- **Marche aléatoire (GBM)** calibrée sur les rendements de la période de calibration (75 % des données) ;
- les 25 % restants servent à mesurer le **taux de réussite observé** sur une période de test jamais utilisée pour la
  calibration ;
- frais et spread déduits à chaque pas ;
- si l'horizon est plus court que la granularité des données (ex. 10 minutes avec des données quotidiennes), le
  simulateur **refuse de calculer** et explique pourquoi ;
- niveau de confiance, intervalle à 90 %, VaR 95 %, avertissements sur les limites du modèle affichés à côté du résultat.

## 4. Architecture

```
src/
  config/assets.ts      Univers d'actifs suivis et sources de données
  data/market.ts        Accès aux API + bascule mode démonstration
  data/market-context.tsx  Fournisseur React des données (rafraîchissement)
  data/demo.ts          Générateur déterministe (données fictives étiquetées)
  lib/stats.ts          Statistiques, indicateurs, Monte Carlo
  lib/scanner.ts        Détection de signaux techniques
  lib/portfolio.ts      Valorisation et reconstitution de la performance
  lib/assistant.ts      Assistant pédagogique local (base de connaissances)
  lib/auth.ts           Supabase Auth (REST + PKCE) ou mode démo local
  store/useStore.ts     État global (zustand, persistance locale)
  i18n/                 Dictionnaires FR/EN + fournisseur (extensible)
  components/           Design system, graphiques, layout
  pages/                Accueil, Marchés, Actif, Simulateur, Scanner, Portefeuille,
                        Alertes, Assistant, Apprendre, Profil, Auth, Tarifs, FAQ,
                        Méthodologie, Légal
```

### Ajouter une langue

Ajouter un dictionnaire dans `src/i18n/` (voir `en.ts`), l'enregistrer dans `src/i18n/index.tsx` et ajouter le code à
`Lang`. Le sélecteur FR/EN est présent dans l'en-tête.

### Hébergement statique (GitHub Pages)

L'application est prête pour GitHub Pages :

- `base: './'` dans `vite.config.ts` : les assets sont chargés en chemins relatifs (fonctionne en sous-dossier `/arena/`).
- `HashRouter` dans `src/main.tsx` : les routes sont du type `/#/marches`, donc **aucune réécriture d'URL** n'est nécessaire.
- `public/.nojekyll` : empêche GitHub de traiter le site avec Jekyll.

#### Déploiement automatique (recommandé)

Le workflow `.github/workflows/deploy.yml` construit le site et publie `dist/` sur la branche **`gh-pages`** à chaque
push. Pour l'activer :

1. Dans le dépôt → **Settings → Pages** → **Source** : choisir **Deploy from a branch**.
2. Branche : **`gh-pages`**, dossier : **`/ (root)`** → Enregistrer.
3. Attendre l'exécution du workflow « Deploy to GitHub Pages » (onglet Actions).

Le site est alors accessible sur `https://liza-bsa.github.io/arena/`.

#### Déploiement manuel

```bash
npm run build
npx gh-pages -d dist   # ou publier le contenu de dist/ sur la branche choisie
```

## 5. Légal

Pages disponibles : **Mentions légales**, **Conditions d'utilisation**, **Politique de confidentialité**,
**Avertissement sur les risques**. L'application affiche en permanence un rappel : outil éducatif, pas un conseil en
investissement, aucun argent réel.

## 6. Limites connues

- Les données de marché dépendent de la disponibilité des API publiques (souvent quotidiennes pour les actions).
- Le mode démo local n'est pas un backend : ne pas utiliser un mot de passe sensible.
- Les actualités ne sont pas affichées (aucun flux configuré) : l'application ne publie pas d'articles inventés.
- Les canaux d'alerte e-mail/Telegram nécessitent une configuration ; sans elle, aucun envoi n'est effectué et
  l'application le signale.

---

© InvestPilot — projet éducatif. Les performances passées ne préjugent pas des performances futures.
