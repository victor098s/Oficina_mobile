import React, { useState } from 'react';
import { View, Text, RefreshControl, StyleSheet } from 'react-native';
import { useApp } from '../context/AppContext';
import {
  Screen,
  Card,
  SectionTitle,
  FieldLabel,
  Input,
  Chip,
  ActionButton,
  PrimaryButton,
} from '../components/ui';
import { radius, spacing, sizes, typography } from '../theme';

function hasVehicleData(v) {
  return [v.marca, v.modelo, v.placa, v.cor, v.ano_fabricacao, v.ano_modelo, v.quilometragem].some(
    (x) => String(x ?? '').trim() !== ''
  );
}

const EMPTY_VEHICLE = {
  marca: '',
  modelo: '',
  placa: '',
  cor: '',
  ano_fabricacao: '',
  ano_modelo: '',
  quilometragem: '',
};

export default function ClientFormScreen({ route, navigation }) {
  const existing = route.params?.client;
  const { invoke, flash, refreshing, refresh, theme } = useApp();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    id: existing?.id,
    nome: existing?.nome || '',
    whatsapp: existing?.whatsapp || '',
    email: existing?.email || '',
    endereco: existing?.endereco || '',
    observacoes: existing?.observacoes || '',
    status: existing?.status || 'Ativo',
    veiculos: (existing?.veiculos?.length ? existing.veiculos : [EMPTY_VEHICLE]).map((v, index) => ({
      id: v.id || undefined,
      marca: v.marca || '',
      modelo: v.modelo || '',
      placa: v.placa || '',
      cor: v.cor || '',
      ano_fabricacao: v.ano_fabricacao ? String(v.ano_fabricacao) : '',
      ano_modelo: v.ano_modelo ? String(v.ano_modelo) : '',
      quilometragem: v.quilometragem != null ? String(v.quilometragem) : '',
      combustivel: v.combustivel || '',
      principal: v.principal ?? (!existing && index === 0),
    })),
  });

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function setVehicle(i, k, v) {
    setForm((f) => {
      const veiculos = [...f.veiculos];
      veiculos[i] = { ...veiculos[i], [k]: v };
      return { ...f, veiculos };
    });
  }

  function addVehicle() {
    setForm((f) => ({ ...f, veiculos: [...f.veiculos, { ...EMPTY_VEHICLE }] }));
  }

  function removeVehicle(i) {
    setForm((f) => {
      const veiculos = f.veiculos.filter((_, idx) => idx !== i);
      return { ...f, veiculos: veiculos.length ? veiculos : [{ ...EMPTY_VEHICLE }] };
    });
  }

  async function save() {
    if (!form.nome.trim()) {
      flash('Informe o nome do cliente.', 'error');
      return;
    }
    const payload = {
      ...form,
      veiculos: form.veiculos
        .filter(hasVehicleData)
        .map((v) => ({
          ...v,
          ano_fabricacao: v.ano_fabricacao ? Number(v.ano_fabricacao) : null,
          ano_modelo: v.ano_modelo ? Number(v.ano_modelo) : null,
          quilometragem: v.quilometragem !== '' ? Number(v.quilometragem) : null,
        })),
    };
    setSaving(true);
    try {
      await invoke('client.save', payload, { successMessage: 'Cliente salvo.' });
      navigation.goBack();
    } catch (e) {
      flash(e.message || 'Não foi possível salvar.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => refresh({ refreshing: true, silent: true })}
          tintColor={theme.tabActive}
        />
      }
    >
      <Card>
        <SectionTitle
          title={existing ? 'Editar cliente' : 'Novo cliente'}
          subtitle="Preencha os dados do cliente e dos veículos."
        />
        <Input label="Nome *" value={form.nome} onChangeText={(v) => set('nome', v)} placeholder="Nome completo" />
        <Input label="WhatsApp" value={form.whatsapp} onChangeText={(v) => set('whatsapp', v)} placeholder="(00) 00000-0000" keyboardType="phone-pad" />
        <Input
          label="Email"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          placeholder="cliente@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Input label="Endereço" value={form.endereco} onChangeText={(v) => set('endereco', v)} placeholder="Rua, número, bairro" />
        <Input label="Observações" value={form.observacoes} onChangeText={(v) => set('observacoes', v)} placeholder="Notas sobre o cliente" multiline />
        <FieldLabel>Status</FieldLabel>
        <View style={styles.chipRow}>
          {['Ativo', 'Inativo'].map((s) => (
            <Chip key={s} label={s} selected={form.status === s} onPress={() => set('status', s)} />
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle
          title="Veículos"
          right={
            <PrimaryButton
              title="Adicionar"
              icon="add"
              size="sm"
              variant="secondary"
              style={styles.headerActionBtn}
              onPress={addVehicle}
            />
          }
        />
        {form.veiculos.map((v, i) => (
          <View
            key={i}
            style={[
              styles.vehicleBox,
              i === form.veiculos.length - 1 && styles.vehicleBoxLast,
              {
                borderColor: theme.line,
                backgroundColor: theme.surface2,
              },
            ]}
          >
            <View style={styles.vehicleHeader}>
              <Text style={[typography.rowTitle, { color: theme.text }]}>
                Veículo {i + 1} {i === 0 ? '(Principal)' : ''}
              </Text>
              {form.veiculos.length > 1 ? (
                <ActionButton
                  title="Remover"
                  icon="trash-outline"
                  tone="red"
                  onPress={() => removeVehicle(i)}
                />
              ) : null}
            </View>
            <Input label="Marca" value={v.marca} onChangeText={(val) => setVehicle(i, 'marca', val)} placeholder="Ex.: VW" />
            <Input label="Modelo" value={v.modelo} onChangeText={(val) => setVehicle(i, 'modelo', val)} placeholder="Ex.: Gol" />
            <Input label="Placa" value={v.placa} onChangeText={(val) => setVehicle(i, 'placa', val)} placeholder="ABC-1234" autoCapitalize="characters" />
            <Input label="Cor" value={v.cor} onChangeText={(val) => setVehicle(i, 'cor', val)} placeholder="Ex.: Prata" />
            <View style={styles.twoColRow}>
              <Input
                label="Ano fabricação"
                value={v.ano_fabricacao}
                onChangeText={(val) => setVehicle(i, 'ano_fabricacao', val)}
                keyboardType="numeric"
                style={styles.colItem}
              />
              <Input
                label="Ano modelo"
                value={v.ano_modelo}
                onChangeText={(val) => setVehicle(i, 'ano_modelo', val)}
                keyboardType="numeric"
                style={styles.colItem}
              />
            </View>
            <Input
              label="KM"
              value={v.quilometragem}
              onChangeText={(val) => setVehicle(i, 'quilometragem', val)}
              keyboardType="numeric"
              style={styles.lastInput}
            />
          </View>
        ))}
      </Card>

      <PrimaryButton
        title={saving ? 'Salvando...' : 'Salvar cliente'}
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
  headerActionBtn: {
    minWidth: sizes.headerBtnMinWidth,
  },
  vehicleBox: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  vehicleBoxLast: {
    marginBottom: 0,
  },
  vehicleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  colItem: {
    flex: 1,
  },
  lastInput: {
    marginBottom: 0,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
});
