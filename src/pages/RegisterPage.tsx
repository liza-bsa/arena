import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signUp } from '../lib/auth';
import { useStore } from '../store/useStore';
import { Button, Card, CardBody, CardHeader, Field, Input, Toggle } from '../components/ui';

export function RegisterPage() {
  const navigate = useNavigate();
  const setUser = useStore((s) => s.setUser);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptRisk, setAcceptRisk] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) return setError('Le mot de passe doit contenir au moins 8 caractères.');
    if (password !== confirm) return setError('Les mots de passe ne correspondent pas.');
    if (!acceptTerms) return setError('Veuillez accepter les conditions d’utilisation.');
    if (!acceptRisk) return setError('Veuillez reconnaitre l’avertissement sur les risques.');
    setLoading(true);
    try {
      const u = await signUp(email, password, name);
      setUser(u);
      navigate('/profil');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Inscription impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader title="Créer un compte gratuit" subtitle="10 000 € de capital virtuel, simulateur, alertes et parcours d’apprentissage." />
        <CardBody>
          <form onSubmit={submit} className="space-y-4">
            <Field label="Nom affiché">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Votre nom" />
            </Field>
            <Field label="Adresse e-mail">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr" />
            </Field>
            <Field label="Mot de passe" hint="8 caractères minimum.">
              <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </Field>
            <Field label="Confirmer le mot de passe">
              <Input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="••••••••" />
            </Field>

            <div className="space-y-3 rounded-xl border border-line bg-night-800/60 p-3">
              <Toggle checked={acceptTerms} onChange={setAcceptTerms} label="J’accepte les conditions d’utilisation et la politique de confidentialité." />
              <Toggle
                checked={acceptRisk}
                onChange={setAcceptRisk}
                label="J’ai compris que les marchés comportent un risque de perte en capital et que les probabilités affichées ne sont pas des garanties."
              />
            </div>

            {error ? <div className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-xs text-down">{error}</div> : null}

            <Button className="w-full" type="submit" disabled={loading}>
              {loading ? 'Création…' : 'Créer mon compte'}
            </Button>
          </form>

          <div className="mt-4 text-center text-xs text-ink-muted">
            Déjà inscrit ? <Link to="/connexion" className="link-brand">Se connecter</Link>
          </div>
          <p className="mt-5 text-[11px] leading-relaxed text-ink-faint">
            En mode démo, le compte est créé localement dans votre navigateur (mot de passe haché). Configurez Supabase
            pour un compte complet avec vérification d’e-mail et Google OAuth.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
