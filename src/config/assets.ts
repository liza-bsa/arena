/**
 * Univers d'actifs suivis par InvestPilot.
 *
 * Chaque actif déclare sa source de données publiques :
 *  - 'coingecko' : API gratuite sans clé (crypto) ;
 *  - 'yahoo'     : API chart gratuite (actions, ETF, indices) ;
 *  - 'stooq'     : CSV quotidien gratuit (repli si Yahoo est bloqué).
 *
 * Si aucune source n'est joignable, l'application bascule en mode démonstration
 * clairement signalé (voir src/data/demo.ts).
 */

export type AssetClass = 'crypto' | 'stock' | 'etf' | 'index';

export type DataSource = 'coingecko' | 'yahoo' | 'stooq';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  klass: AssetClass;
  source: DataSource;
  sourceId: string;
  /** Volatilité annuelle indicative utilisée uniquement par le générateur de démo. */
  demoVol: number;
  /** Dérive annuelle indicative utilisée uniquement par le générateur de démo. */
  demoDrift: number;
  /** Prix de départ de la série de démonstration (ordre de grandeur réaliste). */
  demoPrice: number;
}

export const ASSETS: Asset[] = [
  // Cryptomonnaies
  { id: 'btc', symbol: 'BTC', name: 'Bitcoin', klass: 'crypto', source: 'coingecko', sourceId: 'bitcoin', demoVol: 0.62, demoDrift: 0.35, demoPrice: 62000 },
  { id: 'eth', symbol: 'ETH', name: 'Ethereum', klass: 'crypto', source: 'coingecko', sourceId: 'ethereum', demoVol: 0.78, demoDrift: 0.3, demoPrice: 3200 },
  { id: 'sol', symbol: 'SOL', name: 'Solana', klass: 'crypto', source: 'coingecko', sourceId: 'solana', demoVol: 1.05, demoDrift: 0.4, demoPrice: 145 },
  { id: 'xrp', symbol: 'XRP', name: 'XRP', klass: 'crypto', source: 'coingecko', sourceId: 'ripple', demoVol: 0.95, demoDrift: 0.2, demoPrice: 0.55 },
  { id: 'ada', symbol: 'ADA', name: 'Cardano', klass: 'crypto', source: 'coingecko', sourceId: 'cardano', demoVol: 0.9, demoDrift: 0.1, demoPrice: 0.45 },
  { id: 'doge', symbol: 'DOGE', name: 'Dogecoin', klass: 'crypto', source: 'coingecko', sourceId: 'dogecoin', demoVol: 1.2, demoDrift: 0.15, demoPrice: 0.12 },

  // Actions américaines
  { id: 'aapl', symbol: 'AAPL', name: 'Apple Inc.', klass: 'stock', source: 'yahoo', sourceId: 'AAPL', demoVol: 0.28, demoDrift: 0.12, demoPrice: 195 },
  { id: 'msft', symbol: 'MSFT', name: 'Microsoft Corp.', klass: 'stock', source: 'yahoo', sourceId: 'MSFT', demoVol: 0.26, demoDrift: 0.14, demoPrice: 415 },
  { id: 'nvda', symbol: 'NVDA', name: 'NVIDIA Corp.', klass: 'stock', source: 'yahoo', sourceId: 'NVDA', demoVol: 0.55, demoDrift: 0.45, demoPrice: 130 },
  { id: 'tsla', symbol: 'TSLA', name: 'Tesla Inc.', klass: 'stock', source: 'yahoo', sourceId: 'TSLA', demoVol: 0.65, demoDrift: 0.1, demoPrice: 250 },
  { id: 'amzn', symbol: 'AMZN', name: 'Amazon.com Inc.', klass: 'stock', source: 'yahoo', sourceId: 'AMZN', demoVol: 0.34, demoDrift: 0.12, demoPrice: 185 },
  { id: 'googl', symbol: 'GOOGL', name: 'Alphabet Inc.', klass: 'stock', source: 'yahoo', sourceId: 'GOOGL', demoVol: 0.3, demoDrift: 0.13, demoPrice: 175 },
  { id: 'meta', symbol: 'META', name: 'Meta Platforms Inc.', klass: 'stock', source: 'yahoo', sourceId: 'META', demoVol: 0.4, demoDrift: 0.15, demoPrice: 580 },
  { id: 'jpm', symbol: 'JPM', name: 'JPMorgan Chase & Co.', klass: 'stock', source: 'yahoo', sourceId: 'JPM', demoVol: 0.22, demoDrift: 0.1, demoPrice: 220 },

  // Actions européennes
  { id: 'mc', symbol: 'MC', name: 'LVMH', klass: 'stock', source: 'yahoo', sourceId: 'MC.PA', demoVol: 0.3, demoDrift: 0.06, demoPrice: 610 },
  { id: 'air', symbol: 'AIR', name: 'Airbus SE', klass: 'stock', source: 'yahoo', sourceId: 'AIR.PA', demoVol: 0.32, demoDrift: 0.1, demoPrice: 155 },
  { id: 'or', symbol: 'OR', name: "L'Oréal", klass: 'stock', source: 'yahoo', sourceId: 'OR.PA', demoVol: 0.24, demoDrift: 0.05, demoPrice: 380 },
  { id: 'sie', symbol: 'SIE', name: 'Siemens AG', klass: 'stock', source: 'yahoo', sourceId: 'SIE.DE', demoVol: 0.26, demoDrift: 0.09, demoPrice: 185 },
  { id: 'sap', symbol: 'SAP', name: 'SAP SE', klass: 'stock', source: 'yahoo', sourceId: 'SAP.DE', demoVol: 0.28, demoDrift: 0.12, demoPrice: 245 },

  // ETF
  { id: 'cw8', symbol: 'CW8', name: 'Amundi MSCI World UCITS ETF', klass: 'etf', source: 'yahoo', sourceId: 'CW8.DE', demoVol: 0.16, demoDrift: 0.08, demoPrice: 520 },
  { id: 'spy', symbol: 'SPY', name: 'SPDR S&P 500 ETF Trust', klass: 'etf', source: 'yahoo', sourceId: 'SPY', demoVol: 0.16, demoDrift: 0.1, demoPrice: 590 },
  { id: 'vti', symbol: 'VTI', name: 'Vanguard Total Stock Market ETF', klass: 'etf', source: 'yahoo', sourceId: 'VTI', demoVol: 0.17, demoDrift: 0.1, demoPrice: 280 },

  // Indices
  { id: 'spx', symbol: 'S&P 500', name: 'S&P 500', klass: 'index', source: 'yahoo', sourceId: '%5EGSPC', demoVol: 0.15, demoDrift: 0.09, demoPrice: 5900 },
  { id: 'cac', symbol: 'CAC 40', name: 'CAC 40', klass: 'index', source: 'yahoo', sourceId: '%5EFCHI', demoVol: 0.17, demoDrift: 0.06, demoPrice: 7900 },
  { id: 'dax', symbol: 'DAX', name: 'DAX 40', klass: 'index', source: 'yahoo', sourceId: '%5EGDAXI', demoVol: 0.18, demoDrift: 0.08, demoPrice: 19500 },
  { id: 'stoxx', symbol: 'SX5E', name: 'Euro Stoxx 50', klass: 'index', source: 'yahoo', sourceId: '%5ESTOXX50E', demoVol: 0.16, demoDrift: 0.07, demoPrice: 4900 },
  { id: 'ndx', symbol: 'NDX', name: 'Nasdaq 100', klass: 'index', source: 'yahoo', sourceId: '%5EIXIC', demoVol: 0.22, demoDrift: 0.14, demoPrice: 21000 },
];

export const ASSET_MAP: Record<string, Asset> = Object.fromEntries(ASSETS.map((a) => [a.id, a]));

export const getClassLabel = (klass: AssetClass): string =>
  ({ crypto: 'Cryptomonnaie', stock: 'Action', etf: 'ETF', index: 'Indice' })[klass];

export const CLASS_ORDER: AssetClass[] = ['crypto', 'stock', 'etf', 'index'];
