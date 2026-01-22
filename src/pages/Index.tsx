import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTenant } from '@/contexts/TenantContext';

export default function Index() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: tenantLoading } = useTenant();
  const navigate = useNavigate();

  useEffect(() => {
    if (authLoading || tenantLoading) return;

    if (!user) {
      navigate('/auth');
    } else if (isAdmin) {
      navigate('/admin');
    } else {
      navigate('/agendar');
    }
  }, [user, isAdmin, authLoading, tenantLoading, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );
}
