import { useEffect, useState } from 'react';
import { Calendar, Check, X, Clock } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Appointment {
  id: string;
  data: string;
  hora: string;
  status: string;
  notas: string | null;
  customers: { nome: string; telefone: string | null } | null;
  services: { nome: string; preco: number; duracao: number } | null;
}

export default function AdminAppointments() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchAppointments = async () => {
    if (!tenant?.id) return;

    let query = supabase
      .from('appointments')
      .select('*, customers(nome, telefone), services(nome, preco, duracao)')
      .eq('tenant_id', tenant.id)
      .order('data', { ascending: true })
      .order('hora', { ascending: true });

    if (dateFilter) {
      query = query.eq('data', dateFilter);
    }

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter as 'pendente' | 'confirmado' | 'cancelado' | 'concluido');
    }

    const { data } = await query;
    setAppointments((data as Appointment[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchAppointments();
  }, [tenant?.id, dateFilter, statusFilter]);

  const updateStatus = async (id: string, status: 'pendente' | 'confirmado' | 'cancelado' | 'concluido') => {
    const { error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', id);

    if (error) {
      toast({
        title: 'Erro ao atualizar',
        description: error.message,
        variant: 'destructive',
      });
    } else {
      toast({ title: 'Status atualizado!' });
      fetchAppointments();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmado': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pendente': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'cancelado': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'concluido': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'confirmado': return 'Confirmado';
      case 'pendente': return 'Pendente';
      case 'cancelado': return 'Cancelado';
      case 'concluido': return 'Concluído';
      default: return status;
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
          <h1 className="text-3xl font-display font-bold text-foreground">Agendamentos</h1>
          <p className="mt-1 text-muted-foreground">
            Gerencie todos os agendamentos da sua barbearia
          </p>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-48 bg-input border-border"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48 bg-input border-border">
              <SelectValue placeholder="Filtrar por status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="confirmado">Confirmado</SelectItem>
              <SelectItem value="concluido">Concluído</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Appointments List */}
        {appointments.length === 0 ? (
          <div className="glass-card rounded-xl p-12 text-center">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              Nenhum agendamento encontrado
            </h3>
            <p className="text-muted-foreground">
              Não há agendamentos para os filtros selecionados
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map((appointment) => (
              <div
                key={appointment.id}
                className="glass-card rounded-xl p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    <div className="text-center px-4 py-2 rounded-lg bg-primary/10">
                      <p className="text-2xl font-bold text-primary">
                        {appointment.hora.slice(0, 5)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(appointment.data + 'T00:00:00'), 'dd MMM', { locale: ptBR })}
                      </p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground text-lg">
                        {appointment.customers?.nome || 'Cliente'}
                      </h3>
                      <p className="text-muted-foreground">
                        {appointment.services?.nome || 'Serviço'}
                      </p>
                      {appointment.customers?.telefone && (
                        <p className="text-sm text-muted-foreground">
                          📞 {appointment.customers.telefone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-xl font-bold gold-text">
                        R$ {appointment.services?.preco?.toFixed(2) || '0.00'}
                      </p>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {appointment.services?.duracao || 30} min
                      </div>
                    </div>

                    <div className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(appointment.status)}`}>
                      {getStatusLabel(appointment.status)}
                    </div>

                    {appointment.status === 'pendente' && (
                      <div className="flex gap-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => updateStatus(appointment.id, 'confirmado')}
                          className="hover:bg-green-500/10 text-green-400"
                        >
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => updateStatus(appointment.id, 'cancelado')}
                          className="hover:bg-destructive/10 text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}

                    {appointment.status === 'confirmado' && (
                      <Button
                        size="sm"
                        onClick={() => updateStatus(appointment.id, 'concluido')}
                        className="gold-gradient text-primary-foreground"
                      >
                        Concluir
                      </Button>
                    )}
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
