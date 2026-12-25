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

const PRIORITIES = ['Baixa', 'Média', 'Alta'];
const STATUSES = ['A fazer', 'Em andamento', 'Concluído'];
const EMPTY_CLIENTS = [];

export default function TaskFormScreen({ route, navigation }) {
  const existing = route.params?.task;
  const preselectClientId = route.params?.preselectClientId;
  const { data, invoke, flash } = useApp();
  const [saving, setSaving] = useState(false);
  const clients = data.clients || EMPTY_CLIENTS;

  const [form, setForm] = useState({
    id: existing?.id,
    cliente_id: existing?.cliente_id || preselectClientId || clients[0]?.id || '',
    veiculo_id: existing?.veiculo_id || '',
    nome: existing?.nome || '',
    descricao: existing?.descricao || '',
    prioridade: existing?.prioridade || 'Média',
    status: existing?.status || 'A fazer',
    data_prevista: (existing?.data_prevista || '').slice(0, 10),
    responsavel: existing?.responsavel || '',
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
    if (!form.nome.trim()) { flash('Informe o nome do serviço.', 'error'); return; }
    setSaving(true);
    try {
      await invoke(
        'task.save',
        {
          ...form,
          cliente_id: Number(form.cliente_id),
          veiculo_id: form.veiculo_id ? Number(form.veiculo_id) : null,
        },
        { successMessage: 'Serviço salvo.' }
      );
      navigation.goBack();
    } catch (e) {
      flash(e.message || 'Não foi possível salvar o serviço.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <Card>
        <SectionTitle title={existing ? 'Editar serviço' : 'Novo serviço'} />
        <FieldLabel>Cliente *</FieldLabel>
        <ChipGroup
          items={clients}
          selectedId={form.cliente_id}
          emptyText="Nenhum cliente cadastrado."
          onSelect={(id) => {
            set('cliente_id', id);
            set('veiculo_id', '');
          }}
        />
        {vehicles.length > 0 ? (
          <>
            <FieldLabel style={styles.fieldGap}>Veículo</FieldLabel>
            <ChipGroup
              items={[
                { id: '', nome: 'Nenhum' },
                ...vehicles.map((v) => ({
                  id: v.id,
                  nome: `${v.marca || ''} ${v.modelo || ''} ${v.placa ? `(${v.placa})` : ''}`.trim(),
                })),
              ]}
              selectedId={form.veiculo_id}
              onSelect={(id) => set('veiculo_id', id)}
            />
          </>
        ) : null}

        <Input
          label="Nome do serviço *"
          value={form.nome}
          onChangeText={(v) => set('nome', v)}
          placeholder="Ex.: Troca de óleo"
          style={styles.fieldGap}
        />
        <Input
          label="Descrição"
          value={form.descricao}
          onChangeText={(v) => set('descricao', v)}
          placeholder="Detalhes"
          multiline
        />

        <FieldLabel>Prioridade</FieldLabel>
        <View style={styles.chipRow}>
          {PRIORITIES.map((p) => (
            <Chip key={p} label={p} selected={form.prioridade === p} onPress={() => set('prioridade', p)} />
          ))}
        </View>

        <FieldLabel style={styles.fieldGap}>Status</FieldLabel>
        <View style={styles.chipRow}>
          {STATUSES.map((s) => (
            <Chip key={s} label={s} selected={form.status === s} onPress={() => set('status', s)} />
          ))}
        </View>

        <DateInput
          label="Data prevista"
          value={form.data_prevista}
          onChange={(v) => set('data_prevista', v)}
          placeholder="Selecionar data"
          style={styles.fieldGap}
        />
        <Input
          label="Responsável"
          value={form.responsavel}
          onChangeText={(v) => set('responsavel', v)}
          placeholder="Nome"
          style={styles.lastInput}
        />
      </Card>

      <PrimaryButton
        title={saving ? 'Salvando...' : 'Salvar serviço'}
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

function ChipGroup({ items, selectedId, onSelect, emptyText }) {
  const { theme } = useApp();
  return (
    <View style={styles.chipRow}>
      {items.map((item) => (
        <Chip
          key={String(item.id)}
          label={item.nome}
          selected={String(selectedId) === String(item.id)}
          onPress={() => onSelect(item.id)}
        />
      ))}
      {items.length === 0 && emptyText ? (
        <Text style={[typography.rowSubtitle, { color: theme.muted }]}>{emptyText}</Text>
      ) : null}
    </View>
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
  lastInput: {
    marginBottom: 0,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
});
