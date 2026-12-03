import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
} from '../ui';

export interface ProtectedAdminRouteProps {
  children: ReactNode;
  allowedRoles?: readonly ('admin' | 'arbiter')[];
}

export function ProtectedAdminRoute({
  children,
  allowedRoles = ['admin', 'arbiter'],
}: ProtectedAdminRouteProps) {
  const { isAuthenticated, isAuthorizedAdmin, profile } = useAdminAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin-login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  if (!isAuthorizedAdmin || !profile || !allowedRoles.includes(profile.role)) {
    return (
      <Container size="narrow" className="py-12">
        <Card surface="navy" elevation="elevated" padding="lg">
          <CardHeader>
            <div className="pb-2">
              <Badge variant="gold" icon={<ShieldAlert className="h-3.5 w-3.5" />}>
                403 · Access Restricted
              </Badge>
            </div>
            <CardTitle className="text-white">
              Authorised Administrator Role Required
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-300 leading-relaxed">
              Your authenticated profile does not hold permission to view or modify
              this championship administration module.
            </p>
            <Link to="/">
              <Button
                variant="gold"
                size="md"
                leftIcon={<ArrowLeft className="h-4 w-4" />}
              >
                Return to Championship Portal
              </Button>
            </Link>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return <>{children}</>;
}
