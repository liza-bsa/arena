import { useState } from 'react';
import { Link } from 'react-router-dom';
import { recover, supabaseConfigured } from '../lib/auth';
import { Button, Card, CardBody, CardHeader, Field, Input } from '../components/ui';

export function RecoverPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await recover(email);
      setMessage('Si un compte existe pour cette adresse, un e-mail de réinitialisation vient d’être envoyé.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demande impossible.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card>
        <CardHeader title="Réinitialiser le mot de passe" subtitle="Un lien de réinitialisation sera envoyé si le compte existe." />
        <CardBody>
          {!supabaseConfigured() ? (
            <div className="mb-4 rounded-xl border border-warn/30 bg-warn/10 p-3 text-[11px] leading-relaxed text-warn">
              L’envoi d’e-mails nécessite Supabase Auth. Sans configuration, la réinitialisation par e-mail est
              indisponible ; vous pouvez créer un nouveau compte ou utiliser le mode démo.
            </div>
          ) : null}
          <form onSubmit={submit} className="space-y-4">
            <Field label="Adresse e-mail du compte">
              <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.fr" />
            </Field>
            {message ? <div className="rounded-lg border border-up/30 bg-up/10 px-3 py-2 text-xs text-up">{message}</div> : null}
            {error ? <div className="rounded-lg border border-down/30 bg-down/10 px-3 py-2 text-xs text-down">{error}</div> : null}
            <Button className="w-full" type="submit" disabled={loading}>{loading ? 'Envoi…' : 'Envoyer le lien'}</Button>
          </form>
          <div className="mt-4 text-center text-xs text-ink-muted">
            <Link to="/connexion" className="link-brand">Retour à la connexion</Link>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
