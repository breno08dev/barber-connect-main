import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';

interface Tenant {
  id: string;
  nome: string;
  slug: string;
  plano: string;
  ativo: boolean;
  telefone?: string;
  endereco?: string;
  logo_url?: string;
}

interface UserRole {
  role: 'admin' | 'barbeiro' | 'cliente';
}

interface TenantContextType {
  tenant: Tenant | null;
  userRole: UserRole | null;
  loading: boolean;
  isAdmin: boolean;
  isBarbeiro: boolean;
  isCliente: boolean;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setTenant(null);
      setUserRole(null);
      setLoading(false);
      return;
    }

    const fetchTenantAndRole = async () => {
      setLoading(true);

      // Get user's profile to find tenant
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (profile?.tenant_id) {
        // Fetch tenant details
        const { data: tenantData } = await supabase
          .from('tenants')
          .select('*')
          .eq('id', profile.tenant_id)
          .maybeSingle();

        if (tenantData) {
          setTenant(tenantData as Tenant);
        }

        // Fetch user role
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user.id)
          .eq('tenant_id', profile.tenant_id)
          .maybeSingle();

        if (roleData) {
          setUserRole({ role: roleData.role as 'admin' | 'barbeiro' | 'cliente' });
        }
      }

      setLoading(false);
    };

    fetchTenantAndRole();
  }, [user]);

  const isAdmin = userRole?.role === 'admin';
  const isBarbeiro = userRole?.role === 'barbeiro';
  const isCliente = userRole?.role === 'cliente';

  return (
    <TenantContext.Provider value={{ tenant, userRole, loading, isAdmin, isBarbeiro, isCliente }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
}
