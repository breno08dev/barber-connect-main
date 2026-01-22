import { useEffect, useState } from 'react';
import { Calendar, Users, Scissors, TrendingUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/stat-card';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Appointment {
  id: string;
  data: string;
  hora: string;
  status: string;
  customers: { nome: string } | null;
  services: { nome: string; preco: number } | null;
}

export default function AdminDashboard() {
  const { tenant } = useTenant();
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalCustomers: 0,
    totalServices: 0,
    monthlyRevenue: 0,
  });
  const [todayAppointments, setTodayAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tenant?.id) return;

    const fetchDashboardData = async () => {
      const today = format(new Date(), 'yyyy-MM-dd');
      const startOfMonth = format(new Date(new Date().getFullYear(), new Date().getMonth(), 1), 'yyyy-MM-dd');

      // Fetch today's appointments
      const { data: appointments } = await supabase
        .from('appointments')
        .select('id, data, hora, status, customers(nome), services(nome, preco)')
        .eq('tenant_id', tenant.id)
        .eq('data', today)
        .order('hora');

      // Fetch total customers
      const { count: customerCount } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenant.id);

      // Fetch active services
      const { count: serviceCount } = await supabase
        .from('services')
        .select('*', { count: 'exact', head: true })
        .eq('tenant_id', tenant.id)
        .eq('ativo', true);

      // Fetch monthly revenue (completed appointments)
      const { data: monthlyAppointments } = await supabase
        .from('appointments')
        .select('services(preco)')
        .eq('tenant_id', tenant.id)
        .eq('status', 'concluido')
        .gte('data', startOfMonth);

      const revenue = monthlyAppointments?.reduce((acc, apt) => {
        return acc + (apt.services?.preco || 0);
      }, 0) || 0;

      setStats({
        todayAppointments: appointments?.length || 0,
        totalCustomers: customerCount || 0,
        totalServices: serviceCount || 0,
        monthlyRevenue: revenue,
      });

      setTodayAppointments((appointments as Appointment[]) || []);
      setLoading(false);
    };

    fetchDashboardData();
  }, [tenant?.id]);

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
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Bem-vindo de volta! Aqui está o resumo da sua barbearia.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Agendamentos Hoje"
            value={stats.todayAppointments}
            icon={<Calendar className="h-6 w-6 text-primary" />}
          />
          <StatCard
            title="Total de Clientes"
            value={stats.totalCustomers}
            icon={<Users className="h-6 w-6 text-primary" />}
          />
          <StatCard
            title="Serviços Ativos"
            value={stats.totalServices}
            icon={<Scissors className="h-6 w-6 text-primary" />}
          />
          <StatCard
            title="Faturamento do Mês"
            value={`R$ ${stats.monthlyRevenue.toFixed(2)}`}
            icon={<TrendingUp className="h-6 w-6 text-primary" />}
          />
        </div>

        {/* Today's Appointments */}
        <div className="glass-card rounded-xl p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Agendamentos de Hoje
          </h2>
          {todayAppointments.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              Nenhum agendamento para hoje
            </p>
          ) : (
            <div className="space-y-3">
              {todayAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-lg font-bold text-foreground">{appointment.hora.slice(0, 5)}</p>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {appointment.customers?.nome || 'Cliente'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {appointment.services?.nome || 'Serviço'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                      {appointment.status}
                    </span>
                    <span className="text-sm font-semibold text-primary">
                      R$ {appointment.services?.preco?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
