import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardBody, CardHeader, ProgressBar } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { cx } from '../lib/format';

interface Quiz {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
}

interface Lesson {
  id: string;
  icon: IconName;
  title: string;
  minutes: number;
  summary: string;
  sections: { heading: string; body: string }[];
  quiz: Quiz;
}

const LESSONS: Lesson[] = [
  {
    id: 'bourse',
    icon: 'markets',
    title: 'Comprendre la bourse',
    minutes: 6,
    summary: 'Qu’est-ce qu’un marché, comment un prix se forme, et pourquoi il varie.',
    sections: [
      { heading: 'Un marché d’offre et de demande', body: "Un prix de marché est le résultat de la confrontation entre des acheteurs et des vendeurs. Si plus de monde veut acheter qu’évendre, le prix monte ; si plus de monde veut vendre, il baisse. C’est vrai pour une action, un ETF ou un bitcoin." },
      { heading: 'Les acteurs', body: "Aux particuliers s’ajoutent les investisseurs institutionnels (fonds, banques, assureurs), les entreprises elles-mêmes (rachats d’actions) et les algorithmes de trading. Leurs horizons et leurs motivations diffèrent, ce qui explique une partie de la volatilité." },
      { heading: 'Pourquoi les prix varient', body: "Résultats d’entreprises, taux d’intérêt, inflation, géopolitique, sentiment des investisseurs : les cours intègrent en permanence de nouvelles informations. Une action peut baisser malgré de bons résultats si le marché attendait mieux." },
    ],
    quiz: {
      q: 'Un titre baisse alors que l’entreprise annonce de bons résultats. Quelle est l’explication la plus plausible ?',
      options: [
        'Le marché se trompe toujours',
        'Les investisseurs attendaient encore mieux, ou ont déjà anticipé ces résultats',
        'C’est forcément une manipulation',
        'Les résultats ne servent à rien',
      ],
      answer: 1,
      explanation: 'Les prix intègrent les anticipations. De « bons » résultats jugés insuffisants par rapport aux attentes peuvent faire baisser le titre.',
    },
  },
  {
    id: 'action',
    icon: 'chart',
    title: 'L’action et le dividende',
    minutes: 7,
    summary: 'Propriété d’entreprise, plus-value, dividende et risque spécifique.',
    sections: [
      { heading: 'Être actionnaire', body: "Acheter une action, c’est détenir une fraction d’une entreprise. Vous participez à ses résultats (hausse du cours, dividendes) et à ses risques (pertes, faillite)." },
      { heading: 'Dividende ou plus-value', body: "Il y a deux sources de gain : la plus-value (revendre plus cher) et le revenu (dividende versé par l’entreprise). Un dividende n’est jamais garanti : il peut être réduit ou supprimé." },
      { heading: 'Risque spécifique', body: "Une entreprise peut décevoir, être dépassée par un concurrent ou subir un scandale. C’est le risque spécifique, que la diversification permet de réduire." },
    ],
    quiz: {
      q: 'Quels sont les deux principaux modes de rémunération d’une action ?',
      options: ['Le spread et la commission', 'La plus-value et le dividende', 'Le taux d’intérêt et l’inflation', 'Le bonus et l’intéressement'],
      answer: 1,
      explanation: 'La plus-value (écart entre prix de vente et d’achat) et le dividende (part du résultat distribuée) sont les deux sources de gain.',
    },
  },
  {
    id: 'etf',
    icon: 'portfolio',
    title: 'Les ETF et la diversification',
    minutes: 8,
    summary: 'Réplication d’indice, frais, et construction d’un portefeuille simple.',
    sections: [
      { heading: 'Qu’est-ce qu’un ETF', body: "Un ETF (exchange-traded fund) est un fonds coté en bourse qui réplique un indice (ex. MSCI World, S&P 500, CAC 40). En achetant une part d’ETF, vous achetez indirectement tous les titres de l’indice." },
      { heading: 'Pourquoi des frais bas', body: "La gestion indicielle est peu interventionniste : le fonds suit mécaniquement l’indice. Les frais de gestion sont donc souvent de 0,1 à 0,5 % par an, contre 1 à 2 % pour des fonds actifs." },
      { heading: 'Construire un portefeuille simple', body: "Un portefeuille de base peut combiner un ETF monde (actions mondiales), un ETF obligations (stabilité) et éventuellement un ETF sectoriel. L’allocation dépend de votre horizon et de votre tolérance au risque." },
    ],
    quiz: {
      q: 'Un ETF MSCI World permet principalement de…',
      options: [
        'Parier sur une seule entreprise',
        'Diversifier sur des centaines d’entreprises mondiales en un seul titre',
        'Éviter tout risque de perte',
        'Obtenir un rendement garanti',
      ],
      answer: 1,
      explanation: 'Un ETF indiciel reproduit un panier diversifié. La diversification réduit le risque spécifique, pas le risque de marché.',
    },
  },
  {
    id: 'crypto',
    icon: 'spark',
    title: 'Les cryptomonnaies et leur volatilité',
    minutes: 6,
    summary: 'Blockchain, actifs sans revenu intrinsèque, amplitude des mouvements.',
    sections: [
      { heading: 'Qu’est-ce qu’une cryptomonnaie', body: "Une cryptomonnaie est un actif numérique émis sur une blockchain (registre décentralisé). Bitcoin et Ethereum sont les plus connus, mais des milliers d’actifs existent, avec des profils très différents." },
      { heading: 'Une volatilité extrême', body: "Les cryptomonnaies peuvent varier de 10 à 30 % en une journée, et subir des corrections de 50 % ou plus. Leur valeur repose sur l’adoption, la confiance et la liquidité, sans flux de revenu intrinsèque pour la plupart." },
      { heading: 'Risques spécifiques', body: "Risque technologique, risque réglementaire, risque de plateforme (faillite d’un exchange), risque de liquidité. Ne placez que ce que vous pouvez perdre intégralement." },
    ],
    quiz: {
      q: 'Quelle affirmation est correcte concernant le risque crypto ?',
      options: [
        'Le risque de perte totale est négligeable',
        'Les cryptomonnaies sont garanties par les banques centrales',
        'Seule une petite part du capital devrait y être consacrée, tant le risque est élevé',
        'La volatilité est inférieure à celle des actions',
      ],
      answer: 2,
      explanation: 'La volatilité et le risque spécifique des cryptomonnaies justifient de n’y allouer qu’une fraction limitée du capital.',
    },
  },
  {
    id: 'risque',
    icon: 'shield',
    title: 'Risque, volatilité et horizon',
    minutes: 8,
    summary: 'Mesurer le risque, comprendre le drawdown, choisir un horizon adapté.',
    sections: [
      { heading: 'La volatilité n’est pas la direction', body: "La volatilité mesure l’ampleur des variations, pas leur sens. Un actif très volatil peut monter comme descendre fortement." },
      { heading: 'Le drawdown', body: "Le drawdown maximal mesure la plus forte baisse entre un sommet et le creux qui suit. Un drawdown de 50 % implique qu’il faut +100 % pour revenir au sommet. C’est une raison majeure de ne pas investir de l’argent nécessaire à court terme." },
      { heading: 'Horizon et tolérance', body: "Votre horizon (durée de détention) doit guider votre allocation. Sur moins de 3 à 5 ans, les actifs volatils présentent un risque de perte significatif. Votre tolérance au risque est psychologique : pouvez-vous supporter −30 % sans vendre ?" },
    ],
    quiz: {
      q: 'Après une baisse de 50 %, quelle hausse faut-il pour revenir au prix initial ?',
      options: ['50 %', '75 %', '100 %', '25 %'],
      answer: 2,
      explanation: '100 → 50 (−50 %) ; 50 → 100 (+100 %). Les drawdowns asymétriques sont un effet majeur du risque.',
    },
  },
  {
    id: 'frais',
    icon: 'pricing',
    title: 'Frais, spread et effet boule de neige',
    minutes: 5,
    summary: 'L’impact des coûts sur la performance longue durée.',
    sections: [
      { heading: 'Les coûts visibles et cachés', body: "Commissions de transaction, spread (écart achat/vente), frais de garde, frais de gestion annuels, fiscalité : chaque coût grignote la performance." },
      { heading: 'L’effet sur 20 ans', body: "Un écart de 1 % par an de frais peut réduire la valeur finale d’un portefeuille de 15 à 25 % sur 20 ans, selon les rendements. C’est souvent le facteur le plus contrôlable par l’investisseur." },
      { heading: 'Les comparer', body: "Le simulateur d'InvestPilot intègre les frais et le spread dans ses calculs : une bonne habitude à prendre avant tout investissement." },
    ],
    quiz: {
      q: 'Quel est le principal avantage d’un ETF à faibles frais sur le long terme ?',
      options: [
        'Il élimine le risque de marché',
        'Il réduit la dérive annuelle des coûts, ce qui compose en faveur de l’investisseur',
        'Il garantit un rendement',
        'Il n’a aucun inconvénient',
      ],
      answer: 1,
      explanation: 'Les frais s’accumulent et se composent. Les réduire préserve une part plus importante du rendement brut.',
    },
  },
];

const PROGRESS_KEY = 'investpilot:learn-progress';

export function LearnPage() {
  const [openLesson, setOpenLesson] = useState<string | null>(LESSONS[0].id);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [progress, setProgress] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  }, [progress]);

  const completed = useMemo(() => LESSONS.filter((l) => progress[l.id]).length, [progress]);
  const pct = (completed / LESSONS.length) * 100;
  const lesson = LESSONS.find((l) => l.id === openLesson) ?? null;
  const quizState = lesson ? answers[lesson.id] : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Apprendre</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-muted">
          Des parcours courts et des exercices pour comprendre avant d’agir. Le mode accompagnement peut être désactivé à
          tout moment depuis votre profil.
        </p>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-ink">Progression</span>
          <span className="text-ink-muted">{completed}/{LESSONS.length} leçons</span>
        </div>
        <div className="mt-3"><ProgressBar value={completed / LESSONS.length} /></div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-2">
          {LESSONS.map((l, i) => {
            const done = !!progress[l.id];
            const active = openLesson === l.id;
            return (
              <button
                key={l.id}
                onClick={() => setOpenLesson(l.id)}
                className={cx(
                  'flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                  active ? 'border-brand/40 bg-brand/10' : 'border-line bg-night-850/60 hover:border-brand/25',
                )}
              >
                <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', done ? 'bg-up/15 text-up' : 'bg-night-700 text-ink-soft')}>
                  {done ? <Icon name="check" width={16} height={16} /> : <Icon name={l.icon} width={17} height={17} />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-ink">{i + 1}. {l.title}</span>
                  <span className="block text-[11px] text-ink-faint">{l.minutes} min · {l.summary}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          {lesson ? (
            <Card>
              <CardHeader
                title={lesson.title}
                subtitle={`${lesson.minutes} min de lecture`}
                action={progress[lesson.id] ? <Badge tone="up">Terminée</Badge> : undefined}
              />
              <CardBody className="space-y-5">
                {lesson.sections.map((s) => (
                  <div key={s.heading}>
                    <h4 className="text-sm font-semibold text-ink">{s.heading}</h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{s.body}</p>
                  </div>
                ))}

                <div className="rounded-xl border border-line bg-night-800/60 p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                    <Icon name="target" width={15} height={15} className="text-brand-soft" /> Exercice
                  </div>
                  <p className="text-sm text-ink-soft">{lesson.quiz.q}</p>
                  <div className="mt-3 space-y-2">
                    {lesson.quiz.options.map((opt, i) => {
                      const chosen = quizState === i;
                      const revealed = quizState !== undefined;
                      const correct = lesson.quiz.answer === i;
                      return (
                        <button
                          key={i}
                          disabled={revealed}
                          onClick={() => setAnswers((a) => ({ ...a, [lesson.id]: i }))}
                          className={cx(
                            'w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors',
                            revealed && correct
                              ? 'border-up/50 bg-up/15 text-up'
                              : revealed && chosen
                                ? 'border-down/50 bg-down/15 text-down'
                                : revealed
                                  ? 'border-line text-ink-faint'
                                  : 'border-line text-ink-soft hover:border-brand/40',
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizState !== undefined ? (
                    <div className="mt-3 rounded-lg border border-line bg-night-900/60 p-3 text-[11px] leading-relaxed text-ink-muted">
                      <strong className="text-ink-soft">{quizState === lesson.quiz.answer ? 'Bonne réponse. ' : 'Pas tout à fait. '}</strong>
                      {lesson.quiz.explanation}
                    </div>
                  ) : null}
                  {quizState === lesson.quiz.answer ? (
                    <Button className="mt-4" size="sm" onClick={() => setProgress((p) => ({ ...p, [lesson.id]: true }))}>
                      <Icon name="check" width={14} height={14} /> Marquer la leçon comme terminée
                    </Button>
                  ) : null}
                </div>

                <div className="flex gap-2">
                  <Link to="/simulateur"><Button variant="outline" size="sm">Tester le simulateur</Button></Link>
                  <Link to="/assistant"><Button variant="ghost" size="sm">Poser une question à l’assistant</Button></Link>
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
