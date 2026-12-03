import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Container } from '../components/ui';

export function NotFoundPage() {
  return (
    <Container size="narrow">
      <Card padding="lg">
        <CardHeader>
          <CardTitle as="h2">Page Not Found</CardTitle>
          <CardDescription>
            The championship route you requested does not exist.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link to="/">
            <Button variant="primary" size="md" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Return to Overview
            </Button>
          </Link>
        </CardContent>
      </Card>
    </Container>
  );
}
