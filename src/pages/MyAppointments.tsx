import { useEffect, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Appointment {
  id: string;
  data: string;
  hora: string;
  status: string;
  services: { nome: string; preco: number } | null;
}

export default function MyAppointments() {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = async () => {
    if (!tenant?.id || !user) return;

    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .eq('tenant_id', tenant.id)
      .maybeSingle();

    if (!customer) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('appointments')
      .select('id, data, hora, status, services(nome, preco)')
      .eq('customer_id', customer.id)
      .order('data', { ascending: false })
      .order('hora', { ascending: false });

    setAppointments((data as Appointment[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAppointments();
  }, [tenant?.id, user]);

  const cancelAppointment = async (id: string) => {
    if (!confirm('Deseja cancelar este agendamento?')) return;

    const { error } = await supabase
      .from('appointments')
      .update({ status: 'cancelado' as const })
      .eq('id', id);

    if (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Agendamento cancelado!' });
      fetchAppointments();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmado': return 'bg-green-500/20 text-green-400';
      case 'pendente': return 'bg-yellow-500/20 text-yellow-400';
      case 'cancelado': return 'bg-red-500/20 text-red-400';
      case 'concluido': return 'bg-blue-500/20 text-blue-400';
      default: return 'bg-muted text-muted-foreground';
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
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Meus Agendamentos</h1>
          <p className="mt-1 text-muted-foreground">Visualize e gerencie seus agendamentos</p>
        </div>

        {appointments.length === 0 ? (
          <div className="glass-card rounded-xl p-12 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">Nenhum agendamento</h3>
            <p className="text-muted-foreground">Você ainda não fez nenhum agendamento</p>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map(apt => (
              <div key={apt.id} className="glass-card rounded-xl p-6 flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <div className="text-center px-4 py-2 rounded-lg bg-primary/10">
                    <p className="text-xl font-bold text-primary">{apt.hora.slice(0, 5)}</p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(apt.data + 'T00:00:00'), 'dd MMM', { locale: ptBR })}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{apt.services?.nome}</p>
                    <p className="text-sm gold-text font-bold">R$ {apt.services?.preco?.toFixed(2)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(apt.status)}`}>
                    {apt.status}
                  </span>
                  {(apt.status === 'pendente' || apt.status === 'confirmado') && (
                    <Button size="icon" variant="ghost" onClick={() => cancelAppointment(apt.id)} className="text-destructive hover:bg-destructive/10">
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
