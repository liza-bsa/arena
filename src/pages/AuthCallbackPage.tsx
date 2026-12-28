import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabaseConfigured, supabaseExchangeCode } from '../lib/auth';
import { useStore } from '../store/useStore';
import { Card, CardBody, Spinner } from '../components/ui';

export function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const setUser = useStore((s) => s.setUser);
  const [error, setError] = useState('');

  useEffect(() => {
    const code = params.get('code');
    if (!supabaseConfigured()) {
      setError('Supabase n’est pas configuré : impossible de finaliser la connexion Google.');
      return;
    }
    if (!code) {
      setError('Lien de retour incomplet (aucun code d’autorisation).');
      return;
    }
    supabaseExchangeCode(code)
      .then((u) => {
        setUser(u);
        navigate('/profil');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Échec de l’échange du code.'));
  }, [params, navigate, setUser]);

  return (
    <div className="mx-auto max-w-md py-16">
      <Card>
        <CardBody className="flex flex-col items-center gap-4 py-10 text-center">
          {error ? (
            <>
              <div className="rounded-xl border border-down/30 bg-down/10 px-4 py-3 text-sm text-down">{error}</div>
              <button onClick={() => navigate('/connexion')} className="link-brand text-sm">Retour à la connexion</button>
            </>
          ) : (
            <>
              <Spinner className="h-6 w-6" />
              <div className="text-sm text-ink-muted">Finalisation de la connexion…</div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
