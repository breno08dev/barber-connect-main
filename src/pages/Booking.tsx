import { useEffect, useState } from 'react';
import { Calendar, Clock, Scissors, CheckCircle } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { format, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface Service {
  id: string;
  nome: string;
  duracao: number;
  preco: number;
}

interface Schedule {
  dia_semana: number;
  hora_inicio: string;
  hora_fim: string;
  ativo: boolean;
}

export default function Booking() {
  const { tenant } = useTenant();
  const { user } = useAuth();
  const { toast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [success, setSuccess] = useState(false);

  const dates = Array.from({ length: 14 }, (_, i) => addDays(new Date(), i));

  useEffect(() => {
    if (!tenant?.id) return;
    
    const fetchData = async () => {
      const [servicesRes, schedulesRes] = await Promise.all([
        supabase.from('services').select('*').eq('tenant_id', tenant.id).eq('ativo', true),
        supabase.from('schedules').select('*').eq('tenant_id', tenant.id).eq('ativo', true),
      ]);
      
      setServices((servicesRes.data as Service[]) || []);
      setSchedules((schedulesRes.data as Schedule[]) || []);
      setLoading(false);
    };
    
    fetchData();
  }, [tenant?.id]);

  useEffect(() => {
    if (!selectedDate || !tenant?.id) return;
    
    const dayOfWeek = selectedDate.getDay();
    const schedule = schedules.find(s => s.dia_semana === dayOfWeek);
    
    if (!schedule) {
      setAvailableTimes([]);
      return;
    }

    const generateTimes = async () => {
      const times: string[] = [];
      const [startHour] = schedule.hora_inicio.split(':').map(Number);
      const [endHour] = schedule.hora_fim.split(':').map(Number);
      
      for (let h = startHour; h < endHour; h++) {
        times.push(`${h.toString().padStart(2, '0')}:00`);
        times.push(`${h.toString().padStart(2, '0')}:30`);
      }

      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      const { data: existingAppointments } = await supabase
        .from('appointments')
        .select('hora')
        .eq('tenant_id', tenant.id)
        .eq('data', dateStr)
        .neq('status', 'cancelado');

      const bookedTimes = existingAppointments?.map(a => a.hora.slice(0, 5)) || [];
      setAvailableTimes(times.filter(t => !bookedTimes.includes(t)));
    };

    generateTimes();
  }, [selectedDate, schedules, tenant?.id]);

  const handleBook = async () => {
    if (!selectedService || !selectedDate || !selectedTime || !tenant?.id || !user) return;
    
    setBooking(true);
    
    const { data: customer } = await supabase
      .from('customers')
      .select('id')
      .eq('user_id', user.id)
      .eq('tenant_id', tenant.id)
      .maybeSingle();

    if (!customer) {
      toast({ title: 'Erro', description: 'Cliente não encontrado', variant: 'destructive' });
      setBooking(false);
      return;
    }

    const { error } = await supabase.from('appointments').insert({
      tenant_id: tenant.id,
      customer_id: customer.id,
      service_id: selectedService.id,
      data: format(selectedDate, 'yyyy-MM-dd'),
      hora: selectedTime,
      status: 'pendente',
    });

    if (error) {
      toast({ title: 'Erro ao agendar', description: error.message, variant: 'destructive' });
    } else {
      setSuccess(true);
    }
    setBooking(false);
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

  if (success) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center">
          <div className="h-20 w-20 rounded-full bg-green-500/20 flex items-center justify-center mb-6">
            <CheckCircle className="h-10 w-10 text-green-400" />
          </div>
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">Agendamento Confirmado!</h1>
          <p className="text-muted-foreground mb-6">
            {selectedService?.nome} - {selectedDate && format(selectedDate, "dd 'de' MMMM", { locale: ptBR })} às {selectedTime}
          </p>
          <Button onClick={() => { setSuccess(false); setSelectedService(null); setSelectedDate(null); setSelectedTime(null); }} className="gold-gradient text-primary-foreground">
            Fazer Novo Agendamento
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8 max-w-4xl">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Agendar Horário</h1>
          <p className="mt-1 text-muted-foreground">Escolha o serviço, data e horário</p>
        </div>

        {/* Step 1: Service */}
        <div className="glass-card rounded-xl p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
            <Scissors className="h-5 w-5 text-primary" /> Escolha o Serviço
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map(service => (
              <button
                key={service.id}
                onClick={() => setSelectedService(service)}
                className={cn(
                  "p-4 rounded-lg border text-left transition-all",
                  selectedService?.id === service.id
                    ? "border-primary bg-primary/10"
                    : "border-border hover:border-primary/50"
                )}
              >
                <p className="font-semibold text-foreground">{service.nome}</p>
                <p className="text-sm text-muted-foreground">{service.duracao} min</p>
                <p className="text-lg font-bold gold-text mt-2">R$ {service.preco.toFixed(2)}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Date */}
        {selectedService && (
          <div className="glass-card rounded-xl p-6 animate-fade-in">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Escolha a Data
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {dates.map(date => {
                const daySchedule = schedules.find(s => s.dia_semana === date.getDay());
                const isAvailable = !!daySchedule;
                return (
                  <button
                    key={date.toISOString()}
                    onClick={() => isAvailable && setSelectedDate(date)}
                    disabled={!isAvailable}
                    className={cn(
                      "flex-shrink-0 w-20 p-3 rounded-lg border text-center transition-all",
                      !isAvailable && "opacity-50 cursor-not-allowed",
                      selectedDate?.toDateString() === date.toDateString()
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <p className="text-xs text-muted-foreground">{format(date, 'EEE', { locale: ptBR })}</p>
                    <p className="text-xl font-bold text-foreground">{format(date, 'dd')}</p>
                    <p className="text-xs text-muted-foreground">{format(date, 'MMM', { locale: ptBR })}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Time */}
        {selectedDate && (
          <div className="glass-card rounded-xl p-6 animate-fade-in">
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" /> Escolha o Horário
            </h2>
            {availableTimes.length === 0 ? (
              <p className="text-muted-foreground">Nenhum horário disponível</p>
            ) : (
              <div className="grid grid-cols-4 md:grid-cols-6 gap-3">
                {availableTimes.map(time => (
                  <button
                    key={time}
                    onClick={() => setSelectedTime(time)}
                    className={cn(
                      "p-3 rounded-lg border text-center transition-all",
                      selectedTime === time
                        ? "border-primary bg-primary/10"
                        : "border-border hover:border-primary/50"
                    )}
                  >
                    <p className="font-semibold text-foreground">{time}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Confirm */}
        {selectedService && selectedDate && selectedTime && (
          <Button onClick={handleBook} disabled={booking} className="w-full h-14 gold-gradient text-primary-foreground text-lg font-semibold animate-fade-in">
            {booking ? 'Agendando...' : 'Confirmar Agendamento'}
          </Button>
        )}
      </div>
    </DashboardLayout>
  );
}
