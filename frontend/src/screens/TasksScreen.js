import React, { useMemo, useState } from 'react';
import { View, Text, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  Screen,
  PageHeader,
  Card,
  SearchField,
  SegmentedFilter,
  ActionButton,
  ConfirmDialog,
  Tag,
  statusTone,
  EmptyState,
} from '../components/ui';
import { radius, spacing, typography } from '../theme';
import { formatDateBR } from '../utils/format';

const FILTERS = ['Todos', 'A fazer', 'Em andamento', 'Concluído'];

export default function TasksScreen({ navigation }) {
  const { data, refresh, refreshing, invoke, flash, theme } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Todos');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data.tasks || []).filter((t) => {
      const matchFilter = filter === 'Todos' || (t.status || '') === filter;
      const hay = `${t.nome || ''} ${t.cliente_nome || ''} ${t.veiculo || ''} ${t.placa || ''} ${t.status || ''}`.toLowerCase();
      return matchFilter && (!term || hay.includes(term));
    });
  }, [data.tasks, q, filter]);

  async function toggleDone(task) {
    const next = task.status === 'Concluído' ? 'A fazer' : 'Concluído';
    try {
      await invoke('task.save', { ...task, status: next }, { successMessage: 'Status atualizado.' });
    } catch (e) {
      flash(e.message || 'Erro ao atualizar.', 'error');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await invoke('task.delete', { id: deleteTarget.id }, { successMessage: 'Serviço excluído.' });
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
        subtitle="Gerencie as ordens de serviço"
        actionLabel="Novo"
        actionIcon="add"
        onAction={() => navigation.navigate('TaskForm', {})}
        search={<SearchField value={q} onChangeText={setQ} placeholder="Serviço, cliente, placa..." />}
      >
        <SegmentedFilter options={FILTERS} value={filter} onChange={setFilter} />
      </PageHeader>

      {rows.length === 0 ? (
        <Card>
          <EmptyState icon="construct-outline" text="Nenhum serviço encontrado." />
        </Card>
      ) : null}

      {rows.map((t) => {
        const isDone = t.status === 'Concluído';
        return (
          <Card key={t.id} style={styles.taskCard}>
            <TouchableOpacity
              onPress={() => navigation.navigate('TaskForm', { task: t })}
              activeOpacity={0.75}
            >
              <View style={styles.taskTop}>
                <View style={styles.taskBody}>
                  <Text numberOfLines={1} style={[typography.cardTitle, { color: theme.text }]}>
                    {t.nome}
                  </Text>
                  <Text style={[typography.rowSubtitle, styles.taskMeta, { color: theme.muted }]} numberOfLines={1}>
                    {t.cliente_nome || 'Cliente'}
                    {t.veiculo ? ` • ${t.veiculo}` : ''}
                  </Text>
                </View>
                <Tag text={t.status || 'A fazer'} tone={statusTone(t.status)} />
              </View>
            </TouchableOpacity>

            <View style={[styles.taskFooter, { borderTopColor: theme.line }]}>
              <View style={styles.dateMeta}>
                {t.data_prevista ? (
                  <>
                    <Ionicons name="calendar-outline" size={13} color={theme.muted} />
                    <Text style={[typography.caption, { color: theme.muted }]}>
                      {formatDateBR(t.data_prevista)}
                    </Text>
                  </>
                ) : null}
              </View>
              <View style={styles.taskActions}>
                <ActionButton
                  title={isDone ? 'Reabrir' : 'Concluir'}
                  icon={isDone ? 'refresh-outline' : 'checkmark-outline'}
                  tone="green"
                  onPress={() => toggleDone(t)}
                />
                <ActionButton
                  title="Excluir"
                  icon="trash-outline"
                  tone="red"
                  onPress={() => setDeleteTarget(t)}
                />
              </View>
            </View>
          </Card>
        );
      })}

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Excluir serviço"
        message={`Deseja excluir o serviço "${deleteTarget?.nome || ''}"?`}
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
  taskCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  taskTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  taskBody: {
    flex: 1,
  },
  taskMeta: {
    marginTop: 3,
  },
  taskFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
  },
  dateMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 1,
    flexShrink: 1,
  },
  taskActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
});
