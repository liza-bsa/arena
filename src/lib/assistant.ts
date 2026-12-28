/**
 * Assistant pédagogique local.
 *
 * Il ne fait appel à aucun service tiers : les réponses sont générées à partir
 * des données de marché chargées et d'une base de connaissances interne. Il
 * précise toujours qu'il ne fournit pas de conseil en investissement.
 *
 * L'architecture (interface `answer`) permet de brancher ultérieurement un
 * modèle de langage tout en conservant la même interface et les garde-fous.
 */
import { ASSET_MAP } from '../config/assets';
import type { AssetSnapshot } from '../data/market';
import type { AssetAnalysis } from './scanner';
import { fmtPct, fmtPrice } from './format';

export interface AssistantContext {
  assets: AssetSnapshot[];
  analyses: Record<string, AssetAnalysis>;
}

export interface AssistantReply {
  text: string;
  suggestions?: string[];
}

const DEFAULT_SUGGESTIONS = [
  'C’est quoi la volatilité ?',
  'Explique le RSI',
  'Compare BTC et ETH',
  'Comment fonctionne le simulateur ?',
];

const CONCEPTS: Record<string, { title: string; body: string }> = {
  bourse: {
    title: 'La bourse',
    body: "La bourse est un marché où s'échangent des titres (actions, ETF, obligations). Les prix varient en permanence en fonction de l'offre et de la demande, des résultats des entreprises, des taux d'intérêt et du sentiment des investisseurs. Un investisseur ne « gagne » durablement que si la valeur des actifs achetés augmente ou versent des revenus (dividendes).",
  },
  action: {
    title: 'L’action',
    body: "Une action représente une fraction du capital d'une entreprise. En achetant une action, vous devenez propriétaire d'une part de cette entreprise. Vous pouvez gagner par la hausse du cours et par les dividendes, mais vous pouvez aussi perdre une partie ou la totalité de votre capital si l'entreprise traverse des difficultés.",
  },
  etf: {
    title: 'L’ETF',
    body: "Un ETF (fonds indiciel coté) réplique la performance d'un indice ou d'un panier d'actifs. Il permet de diversifier instantanément : un ETF MSCI World donne accès à des centaines d'entreprises mondiales en un seul titre. Les frais de gestion sont généralement bien inférieurs à ceux des fonds actifs.",
  },
  crypto: {
    title: 'Les cryptomonnaies',
    body: "Les cryptomonnaies sont des actifs numériques décentralisés, émis sur des blockchains. Leur prix est extrêmement volatil : des variations de 10 à 30 % en une journée sont possibles. Elles ne génèrent aucun flux de revenu intrinsèque et leur valeur repose sur la confiance et l'adoption. Le risque de perte totale est réel.",
  },
  volatilite: {
    title: 'La volatilité',
    body: "La volatilité mesure l'amplitude des variations d'un prix, exprimée en pourcentage annualisé. Un actif à 15 % de volatilité annualisée est relativement calme ; à 80 %, il est très agité. Volatilité élevée = mouvements importants, donc gains potentiels plus forts… et pertes potentielles plus fortes. Elle ne mesure pas la direction, seulement l'ampleur.",
  },
  risque: {
    title: 'Le risque',
    body: "Le risque principal en bourse est la perte en capital. Il se matérialise quand le prix de vente est inférieur au prix d'achat. D'autres risques existent : risque de liquidité (impossible de vendre au prix voulu), risque de change, risque de taux, risque spécifique à une entreprise. La diversification et l'horizon long sont les principaux outils de gestion du risque.",
  },
  diversification: {
    title: 'La diversification',
    body: "La diversification consiste à répartir son capital sur plusieurs actifs, secteurs, zones géographiques et classes d'actifs afin qu'aucune mauvaise surprise ne détruise l'ensemble du portefeuille. Elle ne supprime pas le risque de marché, mais elle réduit le risque spécifique à un titre.",
  },
  frais: {
    title: 'Les frais',
    body: "Les frais courants sont : les commissions de transaction (courtage), le spread (écart entre prix d'achat et de vente), les frais de garde, et les frais de gestion annuels d'un fonds ou ETF (souvent 0,1 à 0,5 %). Un frais de 1 % par an peut réduire significativement une performance sur 20 ans. Le simulateur d'InvestPilot les intègre explicitement.",
  },
  rsi: {
    title: 'Le RSI',
    body: "Le RSI (Relative Strength Index) est un oscillateur entre 0 et 100 qui mesure la vitesse et l'ampleur des derniers mouvements. Au-dessus de 70, l'actif est souvent considéré comme suracheté ; sous 30, survendu. Ce sont des zones d'attention, pas des signaux mécaniques : un actif peut rester suracheté longtemps dans une forte tendance.",
  },
  macd: {
    title: 'Le MACD',
    body: "Le MACD est la différence entre deux moyennes mobiles exponentielles (12 et 26 périodes), comparée à sa propre moyenne (ligne de signal, 9 périodes). Un MACD qui croise sa ligne de signal vers le haut est souvent interprété comme un momentum haussier, vers le bas comme un momentum baissier. C'est un indicateur retardé, le plus utile en tendance.",
  },
  moyennes: {
    title: 'Les moyennes mobiles',
    body: "Une moyenne mobile (SMA/EMA) lisse les prix sur une fenêtre donnée (ex. 20 ou 50 jours). Le prix au-dessus de la moyenne suggère une tendance haussière ; en dessous, baissière. Le croisement de deux moyennes (ex. 20/50) est un signal classique, mais retardé.",
  },
  support: {
    title: 'Supports et résistances',
    body: "Un support est un niveau de prix où les acheteurs interviennent historiquement ; une résistance, un niveau où les vendeurs dominent. Une cassure au-dessus d'une résistance peut amorcer une hausse ; une cassure sous un support peut accélérer une baisse. Ces niveaux sont psychologiques et techniques, pas des garanties.",
  },
  strategie: {
    title: 'Stratégies d’investissement',
    body: "Trois approches dominent : l'investissement régulier (lisser son prix d'entrée dans le temps), la gestion indicielle diversifiée (ETF à faibles frais, horizon long) et l'investissement individuel en actions (plus risqué, plus exigeant en analyse). Aucune stratégie ne garantit un résultat ; toutes demandent de comprendre ce que l'on possède.",
  },
  horizon: {
    title: 'L’horizon de placement',
    body: "L'horizon est la durée pendant laquelle vous comptez conserver un investissement. Sur moins de 3 à 5 ans, les marchés actions et les cryptomonnaies présentent un risque de perte important. Un horizon long (10 ans et plus) atténue l'impact de la volatilité à condition d'être capable de supporter les replis sans vendre.",
  },
};

function findConcept(input: string): { title: string; body: string } | null {
  const t = input.toLowerCase();
  const keys: [string[], string][] = [
    [['bourse', 'marché', 'marchés'], 'bourse'],
    [['action', 'actions', 'titre', 'entreprise'], 'action'],
    [['etf', 'trackers', 'fonds indiciel', 'indice'], 'etf'],
    [['crypto', 'bitcoin', 'btc', 'ethereum', 'eth', 'blockchain', 'altcoin'], 'crypto'],
    [['volatil'], 'volatilite'],
    [['risque', 'perdre', 'perte', 'danger'], 'risque'],
    [['diversifi', 'répartition', 'repartir'], 'diversification'],
    [['frais', 'commission', 'spread', 'coût', 'cout'], 'frais'],
    [['rsi', 'surachat', 'survente', 'oscillateur'], 'rsi'],
    [['macd', 'momentum', 'dynamique'], 'macd'],
    [['moyenne mobile', 'sma', 'ema', 'mm20', 'mm50'], 'moyennes'],
    [['support', 'résistance', 'resistance', 'cassure'], 'support'],
    [['stratégie', 'strategie', 'investir', 'approche'], 'strategie'],
    [['horizon', 'durée', 'duree', 'long terme', 'long-terme'], 'horizon'],
  ];
  for (const [words, key] of keys) {
    if (words.some((w) => t.includes(w))) return CONCEPTS[key];
  }
  return null;
}

function findAssetByIdOrSymbol(ctx: AssistantContext, token: string): AssetSnapshot | null {
  const t = token.toLowerCase().trim();
  return (
    ctx.assets.find((s) => s.asset.symbol.toLowerCase() === t || s.asset.id === t || s.asset.name.toLowerCase().includes(t)) ??
    null
  );
}

export function answer(rawInput: string, ctx: AssistantContext): AssistantReply {
  const input = rawInput.toLowerCase().trim();

  if (!input) return { text: 'Posez-moi une question sur les marchés, un indicateur ou un concept.', suggestions: DEFAULT_SUGGESTIONS };

  // Salutations
  if (/^(bonjour|salut|hello|coucou|hey)/.test(input)) {
    return {
      text: "Bonjour. Je suis l'assistant pédagogique d'InvestPilot. Je peux expliquer des concepts (bourse, action, ETF, volatilité, risque, diversification, frais), des indicateurs (RSI, MACD, moyennes mobiles) ou analyser les données actuellement chargées. Je ne fournis aucun conseil en investissement.",
      suggestions: DEFAULT_SUGGESTIONS,
    };
  }

  // Simulateur
  if (input.includes('simulateur') || input.includes('probabilit') || input.includes('objectif') || input.includes('montre-moi')) {
    return {
      text: "Le simulateur estime des probabilités à partir de rendements historiques réels, par deux méthodes : un bootstrap (rééchantillonnage des rendements passés) et une marche aléatoire (GBM). Il rapporte la probabilité d'atteindre votre objectif, la probabilité de perte, la perte à 95 %, la volatilité et les frais. La calibration utilise 75 % des données ; les 25 % restants servent à mesurer le taux de réussite observé. Si l'horizon est plus court que la granularité des données (par ex. 10 minutes avec des données quotidiennes), le simulateur refuse de calculer plutôt que de produire un chiffre trompeur.",
      suggestions: ['C’est quoi la volatilité ?', 'Explique le RSI', 'Comment diversifier ?'],
    };
  }

  // Comparaison
  if (input.includes('compare') || input.includes('comparer') || input.includes(' vs ') || input.includes(' ou ')) {
    const tokens = input.split(/[\s,]+/).filter(Boolean);
    const found = tokens.map((t) => findAssetByIdOrSymbol(ctx, t)).filter(Boolean) as AssetSnapshot[];
    const unique = Array.from(new Map(found.map((s) => [s.asset.id, s])).values());
    if (unique.length >= 2) {
      const [a, b] = unique;
      const aa = ctx.analyses[a.asset.id];
      const ab = ctx.analyses[b.asset.id];
      const text = `Comparaison ${a.asset.name} (${a.asset.symbol}) vs ${b.asset.name} (${b.asset.symbol}) sur les données chargées :\n` +
        `• ${a.asset.symbol} : ${fmtPrice(aa?.price ?? 0)} €, 24 h ${fmtPct(aa?.change1d ?? 0, 2, true)}, volatilité ${fmtPct((aa?.volatilityAnnual ?? 0) * 100, 0)}\n` +
        `• ${b.asset.symbol} : ${fmtPrice(ab?.price ?? 0)} €, 24 h ${fmtPct(ab?.change1d ?? 0, 2, true)}, volatilité ${fmtPct((ab?.volatilityAnnual ?? 0) * 100, 0)}\n` +
        `Actif le plus volatil : ${(aa?.volatilityAnnual ?? 0) >= (ab?.volatilityAnnual ?? 0) ? a.asset.symbol : b.asset.symbol}. ` +
        `Rappel : une comparaison de volatilité ne dit pas quel actif « vaut mieux » ; elle indique seulement l'ampleur des mouvements attendus.`;
      return { text, suggestions: ['C’est quoi la volatilité ?', 'Explique le RSI', 'Comment diversifier ?'] };
    }
    return { text: "Précisez les deux symboles à comparer, par exemple « compare BTC et ETH ».", suggestions: ['Compare BTC et ETH', 'Compare AAPL et MSFT'] };
  }

  // Analyse d'un actif cité
  const tokens = input.split(/[\s,]+/).filter(Boolean);
  const mentioned = tokens.map((t) => findAssetByIdOrSymbol(ctx, t)).filter(Boolean) as AssetSnapshot[];
  if (mentioned.length) {
    const snap = mentioned[0];
    const a = ctx.analyses[snap.asset.id];
    if (a) {
      const signals = a.signals.length ? a.signals.map((s) => `• ${s.label} : ${s.explanation}`).join('\n') : '• Aucun signal technique majeur.';
      const text = `${snap.asset.name} (${snap.asset.symbol}) — cours ${fmtPrice(a.price)} €, variation 24 h ${fmtPct(a.change1d ?? 0, 2, true)}, volatilité annualisée ${fmtPct(a.volatilityAnnual * 100, 0)}, RSI ${a.rsi14?.toFixed(1) ?? '—'}, risque estimé : ${a.risk}.\n\nSignaux :\n${signals}\n\nCes éléments sont des observations techniques calculées sur les données chargées, pas des recommandations.`;
      return { text, suggestions: [`Explique le RSI`, 'C’est quoi la volatilité ?', 'Comment fonctionne le simulateur ?'] };
    }
  }

  // Concepts
  const concept = findConcept(input);
  if (concept) {
    return { text: `${concept.title}. ${concept.body}`, suggestions: ['C’est quoi la volatilité ?', 'Comment diversifier ?', 'Explique le RSI'] };
  }

  // Débutant / mode accompagnement
  if (input.includes('débutant') || input.includes('debutant') || input.includes('commencer') || input.includes('apprendre')) {
    return {
      text: "Pour débuter, je vous suggère cet ordre : 1) comprendre ce qu'est une action et une ETF, 2) comprendre la volatilité et le risque de perte, 3) comprendre les frais et la diversification, 4) utiliser le simulateur avec de petits montants fictifs pour observer comment les probabilités varient selon l'horizon. La page « Apprendre » propose des parcours structurés avec exercices.",
      suggestions: ['C’est quoi une action ?', 'C’est quoi un ETF ?', 'C’est quoi la volatilité ?'],
    };
  }

  return {
    text: "Je n'ai pas trouvé de réponse précise à cette question dans ma base de connaissances. Je peux expliquer : la bourse, les actions, les ETF, les cryptomonnaies, la volatilité, le risque, les frais, la diversification, le RSI, le MACD, les moyennes mobiles, les supports/résistances, ou analyser les données d'un actif (tapez son symbole, ex. BTC).",
    suggestions: DEFAULT_SUGGESTIONS,
  };
}

export { DEFAULT_SUGGESTIONS, CONCEPTS };
