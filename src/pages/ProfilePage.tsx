import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { signOut, supabaseConfigured } from '../lib/auth';
import { fmtDateTime } from '../lib/format';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Field, Select, Toggle } from '../components/ui';
import { Icon } from '../components/Icon';
import { ASSET_MAP } from '../config/assets';
import { usePortfolio, useWatchlist, useAlerts } from '../store/useStore';
import { useMarket } from '../data/market-context';

const LEVELS = [
  { id: 'beginner', label: 'Débutant', hint: 'Je découvre la bourse.' },
  { id: 'intermediate', label: 'Intermédiaire', hint: 'Je connais les bases.' },
  { id: 'advanced', label: 'Avancé', hint: 'Je veux les données brutes.' },
] as const;

const MARKET_OPTIONS = [
  { id: 'crypto', label: 'Cryptomonnaies' },
  { id: 'stock', label: 'Actions' },
  { id: 'etf', label: 'ETF' },
  { id: 'index', label: 'Indices' },
] as const;

export function ProfilePage() {
  const navigate = useNavigate();
  const user = useStore((s) => s.user);
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const setUser = useStore((s) => s.setUser);
  const resetPortfolio = useStore((s) => s.resetPortfolio);
  const pushToast = useStore((s) => s.pushToast);
  const portfolio = usePortfolio();
  const watchlist = useWatchlist();
  const alerts = useAlerts();
  const { snapshot } = useMarket();

  const [level, setLevel] = useState(settings.level);
  const [markets, setMarkets] = useState<string[]>(settings.markets);
  const [mode, setMode] = useState(settings.defaultMode);
  const [notifications, setNotifications] = useState(settings.notifications);
  const [saved, setSaved] = useState(false);

  if (!user) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-ink">Mon profil</h1>
        <EmptyState
          title="Connectez-vous pour gérer votre profil"
          hint="Niveau, marchés suivis, devise, notifications et mode d’interface par défaut."
          action={<Button onClick={() => navigate('/connexion')}>Se connecter</Button>}
        />
      </div>
    );
  }

  const toggleMarket = (id: string) =>
    setMarkets((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Mon profil</h1>
        <p className="mt-1 text-sm text-ink-muted">Préférences d’onboarding et paramètres du compte.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Compte" subtitle="Informations d’identification." />
          <CardBody className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand/20 text-base font-semibold text-brand-soft">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink">{user.name}</div>
                <div className="truncate text-xs text-ink-muted">{user.email}</div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone={user.provider === 'supabase' ? 'brand' : 'warn'}>
                {user.provider === 'supabase' ? 'Compte Supabase' : 'Compte démo local'}
              </Badge>
              <Badge tone={user.emailVerified ? 'up' : 'warn'}>
                E-mail {user.emailVerified ? 'vérifié' : 'non vérifié'}
              </Badge>
            </div>
            <div className="rounded-xl border border-line bg-night-800/60 p-3 text-[11px] leading-relaxed text-ink-muted">
              {supabaseConfigured()
                ? 'Vos identifiants sont gérés par Supabase. La clé utilisée dans le navigateur est une clé anonyme (publique) ; aucune clé secrète n’est exposée.'
                : 'Le mode démo stocke les comptes localement dans ce navigateur, avec un mot de passe haché (SHA-256 salé). Ce mode n’offre pas la sécurité d’un backend de production. Configurez Supabase pour un compte complet.'}
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink font-semibold">{portfolio.positions.length}</div><div className="text-ink-faint">positions</div></div>
              <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink font-semibold">{watchlist.length}</div><div className="text-ink-faint">favoris</div></div>
              <div className="rounded-lg bg-night-800/70 p-2"><div className="text-ink font-semibold">{alerts.length}</div><div className="text-ink-faint">alertes</div></div>
            </div>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Onboarding et préférences" subtitle="Modifiables à tout moment." />
          <CardBody className="space-y-5">
            <Field label="Niveau">
              <div className="grid gap-2 sm:grid-cols-3">
                {LEVELS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setLevel(l.id)}
                    className={
                      level === l.id
                        ? 'rounded-xl border border-brand/50 bg-brand/10 p-3 text-left'
                        : 'rounded-xl border border-line p-3 text-left hover:border-brand/25'
                    }
                  >
                    <div className="text-sm font-medium text-ink">{l.label}</div>
                    <div className="text-[11px] text-ink-muted">{l.hint}</div>
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Marchés suivis" hint="Utilisés pour personnaliser le tableau de bord et les alertes suggérées.">
              <div className="flex flex-wrap gap-2">
                {MARKET_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => toggleMarket(m.id)}
                    className={
                      markets.includes(m.id)
                        ? 'rounded-lg border border-brand/50 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand-soft'
                        : 'rounded-lg border border-line px-3 py-1.5 text-xs text-ink-muted hover:text-ink'
                    }
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Devise">
                <Select value="EUR" disabled>
                  <option value="EUR">EUR (€)</option>
                </Select>
              </Field>
              <Field label="Mode d’interface par défaut">
                <Select value={mode} onChange={(e) => setMode(e.target.value as 'express' | 'accompagnement')}>
                  <option value="accompagnement">Accompagnement (pédagogique)</option>
                  <option value="express">Express (données directes)</option>
                </Select>
              </Field>
            </div>

            <Toggle checked={notifications} onChange={setNotifications} label="Recevoir les notifications internes" />

            <div className="flex items-center gap-3">
              <Button
                onClick={() => {
                  updateSettings({
                    level,
                    markets,
                    defaultMode: mode,
                    notifications,
                    onboarded: true,
                    riskDisclosureAccepted: true,
                  });
                  setSaved(true);
                  pushToast('Préférences enregistrées.', 'success');
                  setTimeout(() => setSaved(false), 2500);
                }}
              >
                {saved ? <Icon name="check" width={15} height={15} /> : null} Enregistrer
              </Button>
              <Button
                variant="ghost"
                onClick={async () => {
                  await signOut();
                  setUser(null);
                  navigate('/');
                }}
              >
                <Icon name="logout" width={15} height={15} /> Se déconnecter
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Favoris" subtitle="Actifs que vous suivez." />
          <CardBody>
            {watchlist.length === 0 ? (
              <div className="text-sm text-ink-muted">Aucun favori pour le moment.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {watchlist.map((id) => (
                  <span key={id} className="rounded-lg border border-line bg-night-800 px-3 py-1.5 text-xs text-ink-soft">
                    {ASSET_MAP[id]?.symbol} <span className="text-ink-faint">{ASSET_MAP[id]?.name}</span>
                  </span>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Zone de gestion" subtitle="Actions irréversibles sur vos données locales." />
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-line bg-night-800/60 p-3">
              <div>
                <div className="text-sm font-medium text-ink">Réinitialiser le portefeuille</div>
                <div className="text-[11px] text-ink-muted">10 000 € de capital fictif, positions et transactions effacées.</div>
              </div>
              <Button variant="outline" size="sm" onClick={resetPortfolio}>Réinitialiser</Button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-down/30 bg-down/5 p-3">
              <div>
                <div className="text-sm font-medium text-ink">Supprimer mon compte démo</div>
                <div className="text-[11px] text-ink-muted">Compte local et données associées supprimés de ce navigateur.</div>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={async () => {
                  const db = localStorage.getItem('investpilot:demo-users');
                  if (db) {
                    const users = JSON.parse(db).filter((u: any) => u.id !== user.id);
                    localStorage.setItem('investpilot:demo-users', JSON.stringify(users));
                  }
                  localStorage.removeItem('investpilot:session');
                  setUser(null);
                  navigate('/');
                  pushToast('Compte démo supprimé.', 'info');
                }}
              >
                Supprimer
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      {snapshot ? (
        <p className="text-[11px] text-ink-faint">
          Dernière synchronisation des données : {fmtDateTime(snapshot.updatedAt ?? Date.now())} · source{' '}
          {snapshot.sourceLabel}.
        </p>
      ) : null}
    </div>
  );
}
