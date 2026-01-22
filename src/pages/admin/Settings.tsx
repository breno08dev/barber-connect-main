import { useState, useEffect } from 'react';
import { Settings, Save, Copy, Check } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/contexts/TenantContext';
import { useToast } from '@/hooks/use-toast';

export default function AdminSettings() {
  const { tenant } = useTenant();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    endereco: '',
    ativo: true,
  });

  useEffect(() => {
    if (tenant) {
      setFormData({
        nome: tenant.nome || '',
        telefone: tenant.telefone || '',
        endereco: tenant.endereco || '',
        ativo: tenant.ativo,
      });
    }
  }, [tenant]);

  const handleSave = async () => {
    if (!tenant?.id) return;
    setSaving(true);

    try {
      const { error } = await supabase
        .from('tenants')
        .update({
          nome: formData.nome,
          telefone: formData.telefone || null,
          endereco: formData.endereco || null,
          ativo: formData.ativo,
        })
        .eq('id', tenant.id);

      if (error) throw error;

      toast({ title: 'Configurações salvas!' });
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

  const copySlug = () => {
    if (tenant?.slug) {
      navigator.clipboard.writeText(tenant.slug);
      setCopied(true);
      toast({ title: 'Código copiado!' });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Configurações</h1>
          <p className="mt-1 text-muted-foreground">
            Configure as informações da sua barbearia
          </p>
        </div>

        {/* Settings Form */}
        <div className="glass-card rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="slug">Código da Barbearia</Label>
            <div className="flex gap-2">
              <Input
                id="slug"
                value={tenant?.slug || ''}
                disabled
                className="bg-muted border-border"
              />
              <Button
                variant="outline"
                onClick={copySlug}
                className="border-border"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Compartilhe este código com seus clientes para que possam se cadastrar
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="nome">Nome da Barbearia</Label>
            <Input
              id="nome"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              className="bg-input border-border"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone">Telefone</Label>
            <Input
              id="telefone"
              value={formData.telefone}
              onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
              className="bg-input border-border"
              placeholder="(00) 00000-0000"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="endereco">Endereço</Label>
            <Input
              id="endereco"
              value={formData.endereco}
              onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
              className="bg-input border-border"
              placeholder="Rua, número, bairro, cidade"
            />
          </div>

          <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50">
            <div>
              <Label htmlFor="ativo">Barbearia Ativa</Label>
              <p className="text-sm text-muted-foreground">
                Desativar impede novos agendamentos
              </p>
            </div>
            <Switch
              id="ativo"
              checked={formData.ativo}
              onCheckedChange={(checked) => setFormData({ ...formData, ativo: checked })}
            />
          </div>

          <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
            <div className="flex items-center gap-2 mb-2">
              <Settings className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-foreground">Plano Atual</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Você está no plano <span className="font-semibold text-primary uppercase">{tenant?.plano || 'basic'}</span>
            </p>
          </div>

          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full gold-gradient text-primary-foreground gap-2"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </div>
    </DashboardLayout>
  );
}
