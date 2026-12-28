import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthUser } from '../lib/auth';

export type Level = 'beginner' | 'intermediate' | 'advanced';
export type InterfaceMode = 'express' | 'accompagnement';

export interface UserSettings {
  level: Level;
  markets: string[];
  currency: 'EUR';
  notifications: boolean;
  defaultMode: InterfaceMode;
  onboarded: boolean;
  riskDisclosureAccepted: boolean;
}

export interface Position {
  assetId: string;
  qty: number;
  avgCost: number;
}

export interface Tx {
  id: string;
  assetId: string;
  side: 'buy' | 'sell';
  qty: number;
  price: number;
  fee: number;
  ts: number;
}

export interface PortfolioState {
  cash: number;
  startCash: number;
  positions: Position[];
  txs: Tx[];
}

export type AlertKind =
  | 'price_above'
  | 'price_below'
  | 'pct_change'
  | 'volatility'
  | 'indicator'
  | 'signal';

export interface AlertChannelState {
  inapp: boolean;
  browser: boolean;
  email: boolean;
  telegram: boolean;
}

export interface AlertRecord {
  id: string;
  assetId: string;
  kind: AlertKind;
  threshold: number;
  active: boolean;
  channels: AlertChannelState;
  createdAt: number;
  lastTriggered: number | null;
  cooldownMin: number;
  history: { ts: number; message: string }[];
}

export interface Toast {
  id: number;
  kind: 'info' | 'success' | 'error';
  message: string;
}

interface UserScoped {
  watchlist: string[];
  portfolio: PortfolioState;
  alerts: AlertRecord[];
}

interface StoreState {
  user: AuthUser | null;
  settings: UserSettings;
  users: Record<string, UserScoped>;
  toasts: Toast[];
  setUser: (u: AuthUser | null) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  toggleFavorite: (assetId: string) => void;
  buy: (assetId: string, qty: number, price: number, feeRate: number) => void;
  sell: (assetId: string, qty: number, price: number, feeRate: number) => void;
  resetPortfolio: () => void;
  addAlert: (a: Omit<AlertRecord, 'id' | 'createdAt' | 'lastTriggered' | 'history'>) => void;
  updateAlert: (id: string, patch: Partial<AlertRecord>) => void;
  deleteAlert: (id: string) => void;
  triggerAlert: (id: string, message: string) => void;
  pushToast: (message: string, kind?: Toast['kind']) => void;
  dismissToast: (id: number) => void;
}

const defaultSettings: UserSettings = {
  level: 'beginner',
  markets: ['crypto', 'stock', 'etf'],
  currency: 'EUR',
  notifications: true,
  defaultMode: 'accompagnement',
  onboarded: false,
  riskDisclosureAccepted: false,
};

const defaultPortfolio = (): PortfolioState => ({
  cash: 10000,
  startCash: 10000,
  positions: [],
  txs: [],
});

const emptyScoped = (): UserScoped => ({
  watchlist: [],
  portfolio: defaultPortfolio(),
  alerts: [],
});

let toastSeq = 1;

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const scopedFor = (userId: string | undefined): UserScoped => {
        if (!userId) return emptyScoped();
        const all = get().users;
        return all[userId] ?? emptyScoped();
      };

      return {
        user: null,
        settings: defaultSettings,
        users: {},
        toasts: [],

        setUser: (user) => {
          if (!user) {
            set({ user: null });
            return;
          }
          const users = { ...get().users };
          if (!users[user.id]) users[user.id] = emptyScoped();
          set({ user, users });
        },

        updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),

        toggleFavorite: (assetId) => {
          const u = get().user;
          if (!u) {
            get().pushToast('Connectez-vous pour enregistrer des favoris.', 'error');
            return;
          }
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          const wl = scoped.watchlist.includes(assetId)
            ? scoped.watchlist.filter((x) => x !== assetId)
            : [...scoped.watchlist, assetId];
          scoped.watchlist = wl;
          users[u.id] = scoped;
          set({ users });
          get().pushToast(wl.includes(assetId) ? 'Ajouté aux favoris.' : 'Retiré des favoris.', 'info');
        },

        buy: (assetId, qty, price, feeRate) => {
          const u = get().user;
          if (!u || qty <= 0 || price <= 0) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          const cost = qty * price * (1 + feeRate);
          if (cost > scoped.portfolio.cash + 1e-9) {
            get().pushToast('Liquidités insuffisantes pour cet achat.', 'error');
            return;
          }
          const portfolio = { ...scoped.portfolio };
          const pos = portfolio.positions.find((p) => p.assetId === assetId);
          const positions = pos
            ? portfolio.positions.map((p) =>
                p.assetId === assetId
                  ? { ...p, qty: p.qty + qty, avgCost: (p.avgCost * p.qty + price * qty) / (p.qty + qty) }
                  : p,
              )
            : [...portfolio.positions, { assetId, qty, avgCost: price }];
          portfolio.positions = positions;
          portfolio.cash -= cost;
          portfolio.txs = [
            {
              id: crypto.randomUUID?.() ?? `${Date.now()}`,
              assetId,
              side: 'buy',
              qty,
              price,
              fee: qty * price * feeRate,
              ts: Date.now(),
            },
            ...portfolio.txs,
          ];
          scoped.portfolio = portfolio;
          users[u.id] = scoped;
          set({ users });
          get().pushToast('Achat virtuel exécuté.', 'success');
        },

        sell: (assetId, qty, price, feeRate) => {
          const u = get().user;
          if (!u || qty <= 0 || price <= 0) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          const portfolio = { ...scoped.portfolio };
          const pos = portfolio.positions.find((p) => p.assetId === assetId);
          if (!pos || pos.qty + 1e-9 < qty) {
            get().pushToast('Position insuffisante pour cette vente.', 'error');
            return;
          }
          const proceeds = qty * price * (1 - feeRate);
          portfolio.positions = portfolio.positions
            .map((p) => (p.assetId === assetId ? { ...p, qty: p.qty - qty } : p))
            .filter((p) => p.qty > 1e-12);
          portfolio.cash += proceeds;
          portfolio.txs = [
            {
              id: crypto.randomUUID?.() ?? `${Date.now()}`,
              assetId,
              side: 'sell',
              qty,
              price,
              fee: qty * price * feeRate,
              ts: Date.now(),
            },
            ...portfolio.txs,
          ];
          scoped.portfolio = portfolio;
          users[u.id] = scoped;
          set({ users });
          get().pushToast('Vente virtuelle exécutée.', 'success');
        },

        resetPortfolio: () => {
          const u = get().user;
          if (!u) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()), portfolio: defaultPortfolio() };
          users[u.id] = scoped;
          set({ users });
          get().pushToast('Portefeuille virtuel réinitialisé (10 000 €).', 'info');
        },

        addAlert: (a) => {
          const u = get().user;
          if (!u) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          const rec: AlertRecord = {
            ...a,
            id: crypto.randomUUID?.() ?? `${Date.now()}`,
            createdAt: Date.now(),
            lastTriggered: null,
            history: [],
          };
          scoped.alerts = [rec, ...scoped.alerts];
          users[u.id] = scoped;
          set({ users });
          get().pushToast('Alerte créée.', 'success');
        },

        updateAlert: (id, patch) => {
          const u = get().user;
          if (!u) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          scoped.alerts = scoped.alerts.map((a) => (a.id === id ? { ...a, ...patch } : a));
          users[u.id] = scoped;
          set({ users });
        },

        deleteAlert: (id) => {
          const u = get().user;
          if (!u) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          scoped.alerts = scoped.alerts.filter((a) => a.id !== id);
          users[u.id] = scoped;
          set({ users });
          get().pushToast('Alerte supprimée.', 'info');
        },

        triggerAlert: (id, message) => {
          const u = get().user;
          if (!u) return;
          const users = { ...get().users };
          const scoped = { ...(users[u.id] ?? emptyScoped()) };
          scoped.alerts = scoped.alerts.map((a) =>
            a.id === id
              ? { ...a, lastTriggered: Date.now(), history: [{ ts: Date.now(), message }, ...a.history].slice(0, 50) }
              : a,
          );
          users[u.id] = scoped;
          set({ users });
        },

        pushToast: (message, kind = 'info') => {
          const id = toastSeq++;
          set({ toasts: [...get().toasts, { id, kind, message }] });
          setTimeout(() => get().dismissToast(id), 4200);
        },

        dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
      };
    },
    {
      name: 'investpilot:v1',
      partialize: (s) => ({ user: s.user, settings: s.settings, users: s.users }),
    },
  ),
);

/* Sélecteurs pratiques */
export const useWatchlist = (): string[] => {
  const user = useStore((s) => s.user);
  const users = useStore((s) => s.users);
  return user ? users[user.id]?.watchlist ?? [] : [];
};

export const usePortfolio = (): PortfolioState => {
  const user = useStore((s) => s.user);
  const users = useStore((s) => s.users);
  return user ? users[user.id]?.portfolio ?? defaultPortfolio() : defaultPortfolio();
};

export const useAlerts = (): AlertRecord[] => {
  const user = useStore((s) => s.user);
  const users = useStore((s) => s.users);
  return user ? users[user.id]?.alerts ?? [] : [];
};

export function defaultPortfolioState(): PortfolioState {
  return defaultPortfolio();
}
