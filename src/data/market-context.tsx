import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getMarketSnapshot, type MarketSnapshot } from './market';

interface MarketContextValue {
  snapshot: MarketSnapshot | null;
  loading: boolean;
  refresh: (force?: boolean) => Promise<void>;
}

const MarketContext = createContext<MarketContextValue>({
  snapshot: null,
  loading: true,
  refresh: async () => {},
});

export function MarketProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<MarketSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = async (force = false) => {
    try {
      const snap = await getMarketSnapshot(force);
      setSnapshot(snap);
    } catch {
      /* les snapshots de démo sont générés localement, cette branche ne devrait pas être atteinte */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    const id = setInterval(() => refresh(), 120_000);
    return () => clearInterval(id);
  }, []);

  const value = useMemo(() => ({ snapshot, loading, refresh }), [snapshot, loading]);
  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket(): MarketContextValue {
  return useContext(MarketContext);
}
