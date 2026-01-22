import { useEffect, useState } from 'react';
import { Clock, Save } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

const DAYS = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' },
];

interface Schedule {
  dia_semana: number;
  hora_inicio: string;
  hora_fim: string;
  ativo: boolean;
}

export default function AdminSchedules() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<Schedule[]>(
    DAYS.map((day) => ({
      dia_semana: day.value,
      hora_inicio: '09:00',
      hora_fim: '18:00',
      ativo: day.value !== 0, // Closed on Sundays by default
    }))
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!tenant?.id) return;

    const fetchSchedules = async () => {
      const { data } = await supabase
        .from('schedules')
        .select('*')
        .eq('tenant_id', tenant.id);

      if (data && data.length > 0) {
        setSchedules(
          DAYS.map((day) => {
            const existing = data.find((s) => s.dia_semana === day.value);
            if (existing) {
              return {
                dia_semana: existing.dia_semana,
                hora_inicio: existing.hora_inicio.slice(0, 5),
                hora_fim: existing.hora_fim.slice(0, 5),
                ativo: existing.ativo,
              };
            }
            return {
              dia_semana: day.value,
              hora_inicio: '09:00',
              hora_fim: '18:00',
              ativo: day.value !== 0,
            };
          })
        );
      }
      setLoading(false);
    };

    fetchSchedules();
  }, [tenant?.id]);

  const updateSchedule = (index: number, field: keyof Schedule, value: any) => {
    setSchedules((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSave = async () => {
    if (!tenant?.id) return;
    setSaving(true);

    try {
      // Delete existing schedules
      await supabase.from('schedules').delete().eq('tenant_id', tenant.id);

      // Insert new schedules
      const { error } = await supabase.from('schedules').insert(
        schedules.map((s) => ({
          tenant_id: tenant.id,
          dia_semana: s.dia_semana,
          hora_inicio: s.hora_inicio,
          hora_fim: s.hora_fim,
          ativo: s.ativo,
        }))
      );

      if (error) throw error;

      toast({ title: 'Horários salvos com sucesso!' });
    } catch (error: any) {
      toast({
        title: 'Erro ao salvar',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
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
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">
              Horários de Funcionamento
            </h1>
            <p className="mt-1 text-muted-foreground">
              Configure os dias e horários de atendimento
            </p>
          </div>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gold-gradient text-primary-foreground gap-2"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Alterações'}
          </Button>
        </div>

        {/* Schedule Cards */}
        <div className="space-y-4">
          {schedules.map((schedule, index) => (
            <div
              key={schedule.dia_semana}
              className="glass-card rounded-xl p-6"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${
                    schedule.ativo ? 'gold-gradient' : 'bg-muted'
                  }`}>
                    <Clock className={`h-6 w-6 ${
                      schedule.ativo ? 'text-primary-foreground' : 'text-muted-foreground'
                    }`} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">
                      {DAYS[index].label}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {schedule.ativo ? 'Aberto' : 'Fechado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  {schedule.ativo && (
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">De</span>
                        <Input
                          type="time"
                          value={schedule.hora_inicio}
                          onChange={(e) => updateSchedule(index, 'hora_inicio', e.target.value)}
                          className="w-28 bg-input border-border"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">até</span>
                        <Input
                          type="time"
                          value={schedule.hora_fim}
                          onChange={(e) => updateSchedule(index, 'hora_fim', e.target.value)}
                          className="w-28 bg-input border-border"
                        />
                      </div>
                    </div>
                  )}
                  <Switch
                    checked={schedule.ativo}
                    onCheckedChange={(checked) => updateSchedule(index, 'ativo', checked)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
