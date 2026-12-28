import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useMarket } from '../data/market-context';
import { useI18n, type Lang } from '../i18n';
import { Icon, type IconName } from './Icon';
import { Button } from './ui';
import { cx, timeAgo } from '../lib/format';

export function Logo({ compact }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand to-brand-deep shadow-glow">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
          <path d="M4 17l5-6 4 3 7-9" />
          <path d="M15 5h5v5" />
        </svg>
      </span>
      {!compact ? (
        <span className="text-[15px] font-semibold tracking-tight text-ink">
          Invest<span className="text-brand-soft">Pilot</span>
        </span>
      ) : null}
    </Link>
  );
}

const navGroups: { title: string; items: { to: string; label: string; icon: IconName }[] }[] = [
  {
    title: 'Analyser',
    items: [
      { to: '/marches', label: 'Marchés', icon: 'markets' },
      { to: '/scanner', label: 'Scanner', icon: 'scanner' },
      { to: '/simulateur', label: 'Simulateur', icon: 'simulator' },
    ],
  },
  {
    title: 'Gérer',
    items: [
      { to: '/portefeuille', label: 'Portefeuille virtuel', icon: 'portfolio' },
      { to: '/alertes', label: 'Alertes', icon: 'bell' },
    ],
  },
  {
    title: 'Comprendre',
    items: [
      { to: '/apprendre', label: 'Apprendre', icon: 'learn' },
      { to: '/assistant', label: 'Assistant', icon: 'assistant' },
      { to: '/methodologie', label: 'Méthodologie', icon: 'book' },
    ],
  },
  {
    title: 'Offre',
    items: [{ to: '/tarifs', label: 'Tarifs', icon: 'pricing' }],
  },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const user = useStore((s) => s.user);
  const settings = useStore((s) => s.settings);
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-4">
        <Logo />
        <p className="mt-3 text-[11px] leading-relaxed text-ink-faint">{t('app.slogan')}</p>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        <NavLink
          to="/"
          onClick={onNavigate}
          className={({ isActive }) =>
            cx(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              isActive ? 'bg-night-700 text-ink' : 'text-ink-muted hover:text-ink hover:bg-night-800',
            )
          }
        >
          <Icon name="home" /> {t('nav.home')}
        </NavLink>
        {navGroups.map((g) => (
          <div key={g.title}>
            <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">{g.title}</div>
            <div className="space-y-1">
              {g.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cx(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                      isActive ? 'bg-night-700 text-ink' : 'text-ink-muted hover:text-ink hover:bg-night-800',
                    )
                  }
                >
                  <Icon name={item.icon} /> {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-5 py-4">
        <div className="flex items-center gap-2 text-[11px] text-ink-faint">
          <Icon name="shield" width={14} height={14} />
          <span>Aucun argent réel. Outil éducatif.</span>
        </div>
        {!settings.onboarded && user ? (
          <Link
            to="/profil"
            onClick={onNavigate}
            className="mt-3 block rounded-xl border border-brand/30 bg-brand/10 px-3 py-2 text-center text-xs font-medium text-brand-soft"
          >
            Terminer mon onboarding
          </Link>
        ) : null}
      </div>
    </div>
  );
}

function DemoBanner() {
  const { snapshot } = useMarket();
  const { t } = useI18n();
  if (!snapshot || snapshot.status === 'live') return null;
  return (
    <div className="sticky top-0 z-40 border-b border-warn/30 bg-warn/10 px-4 py-2 text-center text-[11px] leading-relaxed text-warn backdrop-blur">
      <strong className="font-semibold">MODE DÉMONSTRATION.</strong> {t('demo.banner')}
      {snapshot.updatedAt ? <span className="ml-2 text-warn/70">({timeAgo(snapshot.updatedAt)})</span> : null}
    </div>
  );
}

function RiskStrip() {
  const { t } = useI18n();
  return (
    <div className="border-b border-line bg-night-900/60 px-4 py-1.5 text-center text-[10.5px] text-ink-faint">
      {t('legal.notice')}
    </div>
  );
}

/** Bandeau de mode : rend le choix express / accompagnement réel et réversible. */
function ModeBanner() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const location = useLocation();
  if (settings.defaultMode !== 'accompagnement') return null;
  if (location.pathname === '/apprendre' || location.pathname === '/') return null;
  return (
    <div className="border-b border-brand/20 bg-brand/8 px-4 py-2">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 text-xs">
        <Icon name="learn" width={14} height={14} className="text-brand-soft" />
        <span className="text-ink-soft">
          <strong className="font-semibold text-ink">Mode accompagnement actif.</strong> Chaque indicateur est expliqué
          dans la page <span className="text-brand-soft">Apprendre</span> et l’assistant peut répondre à vos questions.
        </span>
        <div className="ml-auto flex items-center gap-2">
          <Link to="/apprendre" className="text-brand-soft hover:underline">Ouvrir le parcours</Link>
          <button
            onClick={() => updateSettings({ defaultMode: 'express' })}
            className="rounded-lg border border-line px-2.5 py-1 text-[11px] text-ink-muted hover:text-ink"
          >
            Passer en mode express
          </button>
        </div>
      </div>
    </div>
  );
}

function Header({ onMenu }: { onMenu: () => void }) {
  const { t, lang, setLang } = useI18n();
  const user = useStore((s) => s.user);
  const setUser = useStore((s) => s.setUser);
  const navigate = useNavigate();
  const { snapshot } = useMarket();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-night-900/85 backdrop-blur">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        <button onClick={onMenu} className="rounded-lg p-2 text-ink-muted hover:bg-night-700 lg:hidden" aria-label="Menu">
          <Icon name="menu" />
        </button>
        <div className="hidden lg:block">
          <span className="text-[11px] text-ink-faint">
            {snapshot?.updatedAt ? `Données : ${timeAgo(snapshot.updatedAt)}` : 'Données : —'}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-line bg-night-800 p-0.5">
            {(['fr', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                onClick={() => setLang(l)}
                className={cx(
                  'rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase',
                  lang === l ? 'bg-night-600 text-ink' : 'text-ink-faint hover:text-ink-soft',
                )}
              >
                {l}
              </button>
            ))}
          </div>
          {snapshot && snapshot.status !== 'live' ? (
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-warn/30 bg-warn/10 px-2 py-1 text-[10px] font-semibold text-warn">
              <span className="h-1.5 w-1.5 rounded-full bg-warn animate-pulse-dot" /> DÉMO
            </span>
          ) : null}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-line bg-night-800 px-2.5 py-1.5 text-sm text-ink hover:bg-night-700"
              >
                <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/20 text-xs font-semibold text-brand-soft">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:block max-w-[120px] truncate">{user.name}</span>
              </button>
              {menuOpen ? (
                <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-night-850 shadow-card">
                  <div className="border-b border-line px-4 py-3">
                    <div className="text-sm font-medium text-ink">{user.name}</div>
                    <div className="truncate text-[11px] text-ink-muted">{user.email}</div>
                    <div className="mt-1 text-[10px] uppercase tracking-wide text-ink-faint">
                      {user.provider === 'supabase' ? 'Compte Supabase' : 'Compte démo local'}
                    </div>
                  </div>
                  <Link to="/profil" onClick={() => setMenuOpen(false)} className="block px-4 py-2.5 text-sm text-ink-soft hover:bg-night-700">
                    {t('nav.profile')}
                  </Link>
                  <button
                    onClick={async () => {
                      setMenuOpen(false);
                      const { signOut } = await import('../lib/auth');
                      await signOut();
                      setUser(null);
                      navigate('/');
                    }}
                    className="block w-full px-4 py-2.5 text-left text-sm text-down hover:bg-night-700"
                  >
                    {t('nav.logout')}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/connexion')}>
                {t('nav.login')}
              </Button>
              <Button size="sm" onClick={() => navigate('/inscription')}>
                {t('nav.register')}
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { t } = useI18n();
  return (
    <footer className="border-t border-line bg-night-900/60 px-6 py-10">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-ink-muted">{t('risk.short')}</p>
          </div>
          <div>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Produit</div>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li><Link className="hover:text-ink" to="/marches">Marchés</Link></li>
              <li><Link className="hover:text-ink" to="/simulateur">Simulateur</Link></li>
              <li><Link className="hover:text-ink" to="/scanner">Scanner</Link></li>
              <li><Link className="hover:text-ink" to="/portefeuille">Portefeuille virtuel</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Ressources</div>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li><Link className="hover:text-ink" to="/apprendre">Apprendre</Link></li>
              <li><Link className="hover:text-ink" to="/assistant">Assistant</Link></li>
              <li><Link className="hover:text-ink" to="/methodologie">Méthodologie</Link></li>
              <li><Link className="hover:text-ink" to="/tarifs">Tarifs</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">Légal</div>
            <ul className="space-y-2 text-sm text-ink-muted">
              <li><Link className="hover:text-ink" to="/legal/mentions">Mentions légales</Link></li>
              <li><Link className="hover:text-ink" to="/legal/cgu">Conditions d’utilisation</Link></li>
              <li><Link className="hover:text-ink" to="/legal/confidentialite">Confidentialité</Link></li>
              <li><Link className="hover:text-ink" to="/legal/risques">Avertissement sur les risques</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-[11px] text-ink-faint">
          <span>© {new Date().getFullYear()} InvestPilot. Tous droits réservés.</span>
          <span>InvestPilot n’est pas un établissement financier. Aucun conseil en investissement.</span>
        </div>
      </div>
    </footer>
  );
}

function CookieConsent() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!localStorage.getItem('investpilot:cookies')) setVisible(true);
  }, []);
  if (!visible) return null;
  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-night-850/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-6 py-4">
        <p className="flex-1 text-xs leading-relaxed text-ink-muted">
          InvestPilot utilise des cookies strictement nécessaires au fonctionnement (session, préférences) et, avec votre
          accord, des mesures d’audience anonymisées. Vous pouvez accepter ou refuser ; le refus ne limite pas l’accès aux
          fonctions essentielles. Voir notre <Link to="/legal/confidentialite" className="text-brand-soft underline">politique de confidentialité</Link>.
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              localStorage.setItem('investpilot:cookies', 'refused');
              setVisible(false);
            }}
          >
            Refuser
          </Button>
          <Button
            size="sm"
            onClick={() => {
              localStorage.setItem('investpilot:cookies', 'accepted');
              setVisible(false);
            }}
          >
            Accepter
          </Button>
        </div>
      </div>
    </div>
  );
}

function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cx(
            'pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-card animate-fade-up',
            t.kind === 'success'
              ? 'border-up/30 bg-night-850 text-up'
              : t.kind === 'error'
                ? 'border-down/30 bg-night-850 text-down'
                : 'border-line bg-night-850 text-ink-soft',
          )}
        >
          <span className="flex-1">{t.message}</span>
          <button onClick={() => dismiss(t.id)} className="text-ink-faint hover:text-ink" aria-label="Fermer">
            <Icon name="close" width={14} height={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export function AppShell({ children }: { children?: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setDrawer(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-night-900 text-ink">
      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-night-900/70 lg:block">
          <SidebarContent />
        </aside>
        {drawer ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-night-950/70" onClick={() => setDrawer(false)} />
            <div className="absolute left-0 top-0 h-full w-72 border-r border-line bg-night-900">
              <SidebarContent onNavigate={() => setDrawer(false)} />
            </div>
          </div>
        ) : null}
        <div className="min-w-0 flex-1">
          <DemoBanner />
          <RiskStrip />
          <ModeBanner />
          <Header onMenu={() => setDrawer(true)} />
          <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">{children ?? <Outlet />}</main>
          <Footer />
        </div>
      </div>
      <CookieConsent />
      <Toasts />
    </div>
  );
}
