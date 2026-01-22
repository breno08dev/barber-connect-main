import { useEffect, useState } from 'react';
import { Users, UserPlus, Trash2, Shield } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

interface UserWithRole {
  id: string;
  nome: string;
  email: string;
  user_id: string;
  role: {
    role: 'admin' | 'barbeiro' | 'cliente';
  } | null;
}

export default function AdminUsers() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    if (!tenant?.id) return;

    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, nome, email, user_id')
      .eq('tenant_id', tenant.id);

    if (profiles) {
      const usersWithRoles = await Promise.all(
        profiles.map(async (profile) => {
          const { data: roleData } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', profile.user_id)
            .eq('tenant_id', tenant.id)
            .maybeSingle();

          return {
            ...profile,
            role: roleData,
          };
        })
      );
      setUsers(usersWithRoles);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, [tenant?.id]);

  const updateRole = async (userId: string, newRole: 'admin' | 'barbeiro' | 'cliente') => {
    if (!tenant?.id) return;

    const { error } = await supabase
      .from('user_roles')
      .update({ role: newRole })
      .eq('user_id', userId)
      .eq('tenant_id', tenant.id);

    if (error) {
      toast({
        title: 'Erro ao atualizar',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      toast({ title: 'Função atualizada!' });
      fetchUsers();
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'bg-primary/20 text-primary border-primary/30';
      case 'barbeiro': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'cliente': return 'bg-muted text-muted-foreground border-border';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'Administrador';
      case 'barbeiro': return 'Barbeiro';
      case 'cliente': return 'Cliente';
      default: return role;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Usuários</h1>
          <p className="mt-1 text-muted-foreground">
            Gerencie os usuários e suas permissões
          </p>
        </div>

        {/* Users List */}
        {users.length === 0 ? (
          <div className="glass-card rounded-xl p-12 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhum usuário encontrado
            </h3>
            <p className="text-muted-foreground">
              Os usuários aparecerão aqui quando se cadastrarem
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {users.map((user) => (
              <div
                key={user.id}
                className="glass-card rounded-xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 rounded-full gold-gradient flex items-center justify-center">
                      <span className="text-lg font-bold text-primary-foreground">
                        {user.nome.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{user.nome}</h3>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <Badge
                      variant="outline"
                      className={`${getRoleBadgeColor(user.role?.role || 'cliente')}`}
                    >
                      <Shield className="h-3 w-3 mr-1" />
                      {getRoleLabel(user.role?.role || 'cliente')}
                    </Badge>

                    <div className="flex gap-2">
                      {user.role?.role !== 'admin' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateRole(user.user_id, 'admin')}
                          className="border-primary/30 text-primary hover:bg-primary/10"
                        >
                          Tornar Admin
                        </Button>
                      )}
                      {user.role?.role !== 'barbeiro' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateRole(user.user_id, 'barbeiro')}
                          className="border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
                        >
                          Tornar Barbeiro
                        </Button>
                      )}
                      {user.role?.role !== 'cliente' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateRole(user.user_id, 'cliente')}
                        >
                          Tornar Cliente
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
