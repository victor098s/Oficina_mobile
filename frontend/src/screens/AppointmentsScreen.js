import React, { useMemo, useState } from 'react';
import { View, Text, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  Screen,
  PageHeader,
  Card,
  SearchField,
  ActionButton,
  ConfirmDialog,
  Tag,
  statusTone,
  EmptyState,
} from '../components/ui';
import { radius, spacing, typography } from '../theme';
import { formatDateBR } from '../utils/format';

export default function AppointmentsScreen({ navigation }) {
  const { data, refresh, refreshing, invoke, flash, theme } = useApp();
  const [q, setQ] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data.appointments || []).filter((a) => {
      const hay = `${a.cliente || ''} ${a.servico_solicitado || ''} ${a.status || ''} ${a.veiculo || ''}`.toLowerCase();
      return !term || hay.includes(term);
    });
  }, [data.appointments, q]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await invoke('appointment.delete', { id: deleteTarget.id }, { successMessage: 'Agendamento excluído.' });
      setDeleteTarget(null);
    } catch (e) {
      flash(e.message || 'Erro ao excluir.', 'error');
    } finally {
      setDeleting(false);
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
      <PageHeader
        subtitle="Gerencie os horários da oficina"
        actionLabel="Novo"
        actionIcon="add"
        onAction={() => navigation.navigate('AppointmentForm', {})}
        search={<SearchField value={q} onChangeText={setQ} placeholder="Cliente, serviço, status..." />}
      />

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon="calendar-outline" text="Nenhum agendamento encontrado." />
        </Card>
      ) : null}

      {rows.map((a) => (
        <Card key={a.id} style={styles.card}>
          <TouchableOpacity
            onPress={() => navigation.navigate('AppointmentForm', { appointment: a })}
            activeOpacity={0.75}
          >
            <View style={styles.cardTop}>
              <View style={styles.cardMain}>
                <Text style={[typography.cardTitle, { color: theme.text }]} numberOfLines={1}>
                  {a.cliente || 'Cliente'}
                </Text>
                <Text style={[typography.rowSubtitle, styles.serviceText, { color: theme.muted }]} numberOfLines={2}>
                  {a.servico_solicitado || 'Serviço'}
                  {a.veiculo ? ` • ${a.veiculo}` : ''}
                </Text>
              </View>
              <Tag text={a.status || 'Agendado'} tone={statusTone(a.status)} />
            </View>
          </TouchableOpacity>

          <View style={[styles.cardFooter, { borderTopColor: theme.line }]}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={14} color={theme.blue} />
              <Text style={[typography.caption, { color: theme.muted }]}>
                {`${formatDateBR(a.data)} • ${String(a.horario || '').slice(0, 5)}`}
              </Text>
            </View>
            <ActionButton
              title="Excluir"
              icon="trash-outline"
              tone="red"
              onPress={() => setDeleteTarget(a)}
            />
          </View>
        </Card>
      ))}

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Excluir agendamento"
        message={`Deseja excluir o agendamento de ${deleteTarget?.cliente || 'cliente'}?`}
        confirmLabel="Excluir"
        icon="trash-outline"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  cardMain: {
    flex: 1,
  },
  serviceText: {
    marginTop: 3,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 1,
    flexShrink: 1,
  },
});
