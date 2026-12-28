import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { AppShell } from './components/layout';
import { currentUser } from './lib/auth';
import { useStore } from './store/useStore';
import { HomePage } from './pages/HomePage';
import { MarketsPage } from './pages/MarketsPage';
import { AssetDetailPage } from './pages/AssetDetailPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { ScannerPage } from './pages/ScannerPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { AlertsPage } from './pages/AlertsPage';
import { AssistantPage } from './pages/AssistantPage';
import { LearnPage } from './pages/LearnPage';
import { ProfilePage } from './pages/ProfilePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { RecoverPage } from './pages/RecoverPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { PricingPage } from './pages/PricingPage';
import { FaqPage } from './pages/FaqPage';
import { MethodologyPage } from './pages/MethodologyPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';

function SessionBootstrap() {
  const setUser = useStore((s) => s.setUser);
  const location = useLocation();
  useEffect(() => {
    const u = currentUser();
    if (u) setUser(u);
  }, [setUser, location.pathname]);
  return null;
}

export function App() {
  return (
    <>
      <SessionBootstrap />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="marches" element={<MarketsPage />} />
          <Route path="actif/:assetId" element={<AssetDetailPage />} />
          <Route path="simulateur" element={<SimulatorPage />} />
          <Route path="scanner" element={<ScannerPage />} />
          <Route path="portefeuille" element={<PortfolioPage />} />
          <Route path="alertes" element={<AlertsPage />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="apprendre" element={<LearnPage />} />
          <Route path="profil" element={<ProfilePage />} />
          <Route path="connexion" element={<LoginPage />} />
          <Route path="inscription" element={<RegisterPage />} />
          <Route path="mot-de-passe-oublie" element={<RecoverPage />} />
          <Route path="auth/callback" element={<AuthCallbackPage />} />
          <Route path="tarifs" element={<PricingPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="methodologie" element={<MethodologyPage />} />
          <Route path="legal/:doc" element={<LegalPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}
