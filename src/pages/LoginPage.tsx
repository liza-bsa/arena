import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signIn, supabaseConfigured, supabaseGoogleUrl } from '../lib/auth';
import { useStore } from '../store/useStore';
import { Button, Card, CardBody, CardHeader, Field, Input } from '../components/ui';
import { Icon } from '../components/Icon';

export function LoginPage() {
  const navigate = useNavigate();
  const setUser = useStore((s) => s.setUser);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await signIn(email, password);
      setUser(u);
      navigate(u.emailVerified ? '/profil' : '/profil');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader title="Connexion" subtitle="Accédez à votre portefeuille virtuel et à vos alertes." />
        <CardBody>
          {supabaseConfigured() ? (
            <Button
              variant="secondary"
              className="w-full"
              onClick={async () => {
                const url = await supabaseGoogleUrl();
                window.location.href = url;
              }}
            >
              <Icon name="globe" width={16} height={16} /> Continuer avec Google
            </Button>
          ) : (
            <div className="mb-4 rounded-xl border border-line bg-night-800/60 p-3 text-[11px] leading-relaxed text-ink-muted">
              <strong className="text-ink-soft">Google OAuth non configuré.</strong> Définissez VITE_SUPABASE_URL et
              VITE_SUPABASE_ANON_KEY dans un fichier .env pour activer la connexion Google et la gestion de compte
              Supabase. En attendant, la connexion par e-mail fonctionne en mode démo local.
            </div>
          )}

          <div className="my-4 flex items-center gap-3 text-[11px] text-ink-faint">
            <span className="h-px flex-1 bg-line" /> ou <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={submit} className="space-y-4">
            <Field label="Adresse e-mail">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr" />
            </Field>
            <Field label="Mot de passe">
              <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </Field>
            {error ? <div className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-xs text-down">{error}</div> : null}
            <Button className="w-full" type="submit" disabled={loading}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs">
            <Link to="/mot-de-passe-oublie" className="link-brand">Mot de passe oublié ?</Link>
            <Link to="/inscription" className="link-brand">Créer un compte</Link>
          </div>
          <p className="mt-5 text-[11px] leading-relaxed text-ink-faint">
            En vous connectant, vous acceptez les <Link to="/legal/cgu" className="link-brand">conditions d’utilisation</Link> et
            la <Link to="/legal/confidentialite" className="link-brand">politique de confidentialité</Link>.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
