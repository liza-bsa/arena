import { Button, Card, CardBody } from '../components/ui';
import { useNavigate } from 'react-router-dom';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="mx-auto max-w-md py-16">
      <Card>
        <CardBody className="py-12 text-center">
          <div className="text-5xl font-semibold text-brand-soft">404</div>
          <h1 className="mt-3 text-lg font-semibold text-ink">Page introuvable</h1>
          <p className="mt-2 text-sm text-ink-muted">La page demandée n'existe pas ou a été déplacée.</p>
          <Button className="mt-6" onClick={() => navigate('/')}>Retour à l’accueil</Button>
        </CardBody>
      </Card>
    </div>
  );
}
