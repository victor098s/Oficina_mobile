import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import {
  Screen,
  Card,
  SectionTitle,
  FieldLabel,
  Input,
  PrimaryButton,
  Chip,
} from '../components/ui';
import DateInput from '../components/DateInput';
import { spacing, typography } from '../theme';
import { todayISO } from '../utils/format';

const STATUSES = ['Agendado', 'Confirmado', 'Em andamento', 'Concluído', 'Cancelado'];
const EMPTY_CLIENTS = [];

export default function AppointmentFormScreen({ route, navigation }) {
  const existing = route.params?.appointment;
  const preselectClientId = route.params?.preselectClientId;
  const { data, invoke, flash, theme } = useApp();
  const clients = data.clients || EMPTY_CLIENTS;
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    id: existing?.id,
    cliente_id: existing?.cliente_id || preselectClientId || clients[0]?.id || '',
    veiculo_id: existing?.veiculo_id || '',
    servico_solicitado: existing?.servico_solicitado || '',
    data: (existing?.data || todayISO()).slice(0, 10),
    horario: String(existing?.horario || '09:00').slice(0, 5),
    duracao: String(existing?.duracao || 60),
    observacoes: existing?.observacoes || '',
    status: existing?.status || 'Agendado',
  });

  const selectedClient = useMemo(
    () => clients.find((c) => String(c.id) === String(form.cliente_id)),
    [clients, form.cliente_id]
  );
  const vehicles = selectedClient?.veiculos || [];

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function save() {
    if (!form.cliente_id) { flash('Selecione um cliente.', 'error'); return; }
    if (!form.servico_solicitado.trim()) { flash('Informe o serviço solicitado.', 'error'); return; }
    if (!form.data) { flash('Informe a data do agendamento.', 'error'); return; }
    if (!form.horario) { flash('Informe o horário do agendamento.', 'error'); return; }
    setSaving(true);
    try {
      await invoke(
        'appointment.save',
        {
          ...form,
          cliente_id: Number(form.cliente_id),
          veiculo_id: form.veiculo_id ? Number(form.veiculo_id) : null,
          duracao: Number(form.duracao || 60),
        },
        { successMessage: 'Agendamento salvo.' }
      );
      navigation.goBack();
    } catch (e) {
      flash(e.message || 'Não foi possível salvar o agendamento.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <SectionTitle title={existing ? 'Editar agendamento' : 'Novo agendamento'} />
        <FieldLabel>Cliente *</FieldLabel>
        <View style={styles.chipRow}>
          {clients.map((c) => (
            <Chip
              key={String(c.id)}
              label={c.nome}
              selected={String(form.cliente_id) === String(c.id)}
              onPress={() => {
                set('cliente_id', c.id);
                set('veiculo_id', '');
              }}
            />
          ))}
          {clients.length === 0 ? (
            <Text style={[typography.rowSubtitle, { color: theme.muted }]}>
              Nenhum cliente cadastrado.
            </Text>
          ) : null}
        </View>

        {vehicles.length > 0 ? (
          <>
            <FieldLabel style={styles.fieldGap}>Veículo</FieldLabel>
            <View style={styles.chipRow}>
              <Chip label="Nenhum" selected={!form.veiculo_id} onPress={() => set('veiculo_id', '')} />
              {vehicles.map((v) => (
                <Chip
                  key={String(v.id)}
                  label={`${v.marca || ''} ${v.modelo || ''} ${v.placa ? `(${v.placa})` : ''}`.trim()}
                  selected={String(form.veiculo_id) === String(v.id)}
                  onPress={() => set('veiculo_id', v.id)}
                />
              ))}
            </View>
          </>
        ) : null}

        <Input
          label="Serviço solicitado *"
          value={form.servico_solicitado}
          onChangeText={(v) => set('servico_solicitado', v)}
          placeholder="Ex.: Revisão, troca de óleo"
          style={styles.fieldGap}
        />
        <DateInput
          label="Data *"
          value={form.data}
          onChange={(v) => set('data', v)}
          placeholder="Selecionar data"
        />
        <View style={styles.twoColRow}>
          <Input
            label="Horário (HH:MM) *"
            value={form.horario}
            onChangeText={(v) => set('horario', v)}
            placeholder="09:00"
            autoCapitalize="none"
            style={styles.colItem}
          />
          <Input
            label="Duração (min)"
            value={form.duracao}
            onChangeText={(v) => set('duracao', v)}
            placeholder="60"
            keyboardType="numeric"
            style={styles.colItem}
          />
        </View>
        <Input
          label="Observações"
          value={form.observacoes}
          onChangeText={(v) => set('observacoes', v)}
          placeholder="Detalhes"
          multiline
        />

        <FieldLabel>Status</FieldLabel>
        <View style={styles.chipRow}>
          {STATUSES.map((s) => (
            <Chip key={s} label={s} selected={form.status === s} onPress={() => set('status', s)} />
          ))}
        </View>
      </Card>

      <PrimaryButton
        title={saving ? 'Salvando...' : 'Salvar agendamento'}
        onPress={save}
        disabled={saving}
        loading={saving}
        size="lg"
        icon="checkmark"
        style={styles.submitBtn}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  fieldGap: {
    marginTop: spacing.xs,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  colItem: {
    flex: 1,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
});
