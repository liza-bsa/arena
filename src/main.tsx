import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { I18nProvider } from './i18n';
import { MarketProvider } from './data/market-context';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <MarketProvider>
        {/* HashRouter : compatible GitHub Pages (pas de réécriture d'URL côté serveur). */}
        <HashRouter>
          <App />
        </HashRouter>
      </MarketProvider>
    </I18nProvider>
  </React.StrictMode>,
);
