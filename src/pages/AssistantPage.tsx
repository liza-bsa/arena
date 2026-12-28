import { useEffect, useMemo, useRef, useState } from 'react';
import { useMarket } from '../data/market-context';
import { analyseSnapshot } from '../lib/scanner';
import { answer, DEFAULT_SUGGESTIONS } from '../lib/assistant';
import { cx } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader } from '../components/ui';
import { Icon } from '../components/Icon';
import { Link } from 'react-router-dom';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  suggestions?: string[];
}

let seq = 1;

export function AssistantPage() {
  const { snapshot } = useMarket();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 0,
      role: 'assistant',
      text: "Bonjour, je suis l'assistant pédagogique d'InvestPilot. Je peux expliquer des notions (bourse, action, ETF, volatilité, risque, diversification, frais), des indicateurs (RSI, MACD, moyennes mobiles) et analyser les données de marché actuellement chargées. Je ne délivre aucun conseil en investissement.",
      suggestions: DEFAULT_SUGGESTIONS,
    },
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  const ctx = useMemo(
    () => ({
      assets: snapshot?.assets ?? [],
      analyses: snapshot
        ? Object.fromEntries(analyseSnapshot(snapshot.assets).map((a) => [a.assetId, a]))
        : {},
    }),
    [snapshot],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  const send = (text: string) => {
    const q = text.trim();
    if (!q) return;
    const reply = answer(q, ctx);
    setMessages((m) => [
      ...m,
      { id: seq++, role: 'user', text: q },
      { id: seq++, role: 'assistant', text: reply.text, suggestions: reply.suggestions },
    ]);
    setInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Assistant pédagogique</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-muted">
          Un assistant local qui s'appuie sur les données chargées. Il explique, il ne recommande pas. Aucune garantie de
          gain, aucune prédiction.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="flex flex-col lg:col-span-2">
          <CardHeader
            title="Conversation"
            subtitle="Réponses générées localement à partir des données affichées."
            action={<Badge tone="brand"><Icon name="shield" width={12} height={12} /> Sans conseil en investissement</Badge>}
          />
          <CardBody className="flex min-h-[420px] flex-1 flex-col">
            <div className="flex-1 space-y-4 overflow-y-auto pr-1">
              {messages.map((m) => (
                <div key={m.id} className={cx('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cx(
                      'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line',
                      m.role === 'user'
                        ? 'bg-brand text-white rounded-br-md'
                        : 'bg-night-800 text-ink-soft border border-line rounded-bl-md',
                    )}
                  >
                    {m.text}
                    {m.suggestions ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.suggestions.map((s) => (
                          <button
                            key={s}
                            onClick={() => send(s)}
                            className="rounded-lg border border-line bg-night-900/60 px-2.5 py-1 text-[11px] text-ink-soft hover:border-brand/40 hover:text-ink"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              ))}
              <div ref={endRef} />
            </div>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ex. : Explique le RSI, Compare BTC et ETH, C'est quoi un ETF ?"
                className="h-11 flex-1 rounded-xl border border-line bg-night-800 px-3.5 text-sm text-ink placeholder:text-ink-faint focus:outline-none focus:border-brand/60"
              />
              <Button type="submit" disabled={!input.trim()}>Envoyer</Button>
            </form>
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Questions fréquentes" />
            <CardBody className="space-y-2">
              {[
                'C’est quoi la volatilité ?',
                'Explique le RSI',
                'Explique le MACD',
                'Compare BTC et ETH',
                'Comment diversifier ?',
                'Comment fonctionne le simulateur ?',
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="w-full rounded-lg border border-line bg-night-800/60 px-3 py-2 text-left text-xs text-ink-soft hover:border-brand/40 hover:text-ink"
                >
                  {q}
                </button>
              ))}
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Limites de l’assistant" />
            <CardBody className="space-y-2 text-[11px] leading-relaxed text-ink-muted">
              <p>
                Les réponses sont produites par une base de connaissances interne et par lecture des données affichées.
                Elles ne remplacent ni un conseiller agréé, ni votre propre analyse.
              </p>
              <p>
                En mode démonstration, les données sont simulées : les analyses de l'assistant sont donc elles aussi
                fictives et identifiées comme telles.
              </p>
              <Link to="/methodologie" className="link-brand">Voir la méthodologie</Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
