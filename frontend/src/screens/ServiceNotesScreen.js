import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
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
  LoadingBlock,
} from '../components/ui';
import { radius, spacing, typography } from '../theme';
import { formatDateBR, moneyBR } from '../utils/format';
import { apiInvoke } from '../api/client';

const FILTERS = ['Ativas', 'Arquivadas', 'Todas'];

function buildListParams(query, filter) {
  const params = {};
  const trimmed = String(query || '').trim();
  if (trimmed) params.query = trimmed;
  if (filter === 'Arquivadas') params.status = 'Arquivada';
  else if (filter === 'Todas') params.incluir_arquivadas = true;
  return params;
}

export default function ServiceNotesScreen({ navigation }) {
  const { flash, refresh, theme } = useApp();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('Ativas');
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dialog, setDialog] = useState(null); // { mode: 'archive' | 'delete', note }
  const [busy, setBusy] = useState(false);
  const [updatingPaymentIds, setUpdatingPaymentIds] = useState(() => new Set());
  const isFirstFilterEffect = useRef(true);

  const load = useCallback(async (opts = {}) => {
    const query = opts.query ?? q;
    const activeFilter = opts.filter ?? filter;
    if (opts.refreshing) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await apiInvoke('nota.list', buildListParams(query, activeFilter));
      const list = Array.isArray(res) ? res : (Array.isArray(res?.items) ? res.items : []);
      setNotes(list);
    } catch (e) {
      flash(e.message || 'Erro ao carregar notas.', 'error');
      setNotes([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [q, filter, flash]);

  useFocusEffect(
    useCallback(() => {
      load({ query: q, filter });
    }, [load, q, filter])
  );

  useEffect(() => {
    if (isFirstFilterEffect.current) {
      isFirstFilterEffect.current = false;
      return;
    }
    const t = setTimeout(() => {
      load({ refreshing: true, query: q, filter });
    }, 250);
    return () => clearTimeout(t);
  }, [q, filter, load]);

  async function handleRestore(note) {
    try {
      await apiInvoke('nota.status', { id_nota: note.id_nota, status: 'Emitida' });
      flash('Nota restaurada.');
      await load({ refreshing: true, query: q, filter });
      refresh({ silent: true, suppressFlash: true });
    } catch (e) {
      flash(e.message || 'Erro ao restaurar nota.', 'error');
    }
  }

  async function handlePaymentStatusChange(note) {
    if (!note?.id_nota || updatingPaymentIds.has(note.id_nota)) return;
    const previousStatus = note.status_pagamento || 'A pagar';
    const nextStatus = previousStatus === 'Pago' ? 'A pagar' : 'Pago';

    setNotes((current) =>
      current.map((item) =>
        item.id_nota === note.id_nota ? { ...item, status_pagamento: nextStatus } : item
      )
    );
    setUpdatingPaymentIds((current) => new Set(current).add(note.id_nota));

    try {
      const saved = await apiInvoke('nota.paymentStatus', {
        id_nota: note.id_nota,
        status_pagamento: nextStatus,
      });
      const currentNote = await apiInvoke('nota.get', { id_nota: note.id_nota });
      setNotes((current) =>
        current.map((item) =>
          item.id_nota === note.id_nota ? { ...item, ...(saved || {}), ...(currentNote || {}) } : item
        )
      );
      await refresh({ silent: true, suppressFlash: true });
      flash(`Pagamento da nota ${note.numero_nota || ''} atualizado.`);
    } catch (e) {
      setNotes((current) =>
        current.map((item) =>
          item.id_nota === note.id_nota ? { ...item, status_pagamento: previousStatus } : item
        )
      );
      flash(e.message || 'Não foi possível atualizar o pagamento.', 'error');
    } finally {
      setUpdatingPaymentIds((current) => {
        const next = new Set(current);
        next.delete(note.id_nota);
        return next;
      });
    }
  }

  async function handleConfirmDialog() {
    if (!dialog?.note) return;
    setBusy(true);
    try {
      if (dialog.mode === 'archive') {
        await apiInvoke('nota.status', { id_nota: dialog.note.id_nota, status: 'Arquivada' });
        flash('Nota arquivada.');
      } else {
        await apiInvoke('nota.delete', { id_nota: dialog.note.id_nota });
        flash('Nota excluída.');
      }
      setDialog(null);
      await load({ refreshing: true, query: q, filter });
      refresh({ silent: true, suppressFlash: true });
    } catch (e) {
      flash(
        e.message || (dialog.mode === 'archive' ? 'Erro ao arquivar.' : 'Erro ao excluir.'),
        'error'
      );
    } finally {
      setBusy(false);
    }
  }

  const emptyText =
    filter === 'Arquivadas'
      ? 'Nenhuma nota arquivada.'
      : filter === 'Todas'
        ? 'Nenhuma nota encontrada.'
        : 'Nenhuma nota ativa encontrada.';

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => load({ refreshing: true, query: q, filter })}
          tintColor={theme.tabActive}
        />
      }
    >
      <PageHeader
        subtitle="Consulte as notas emitidas e arquivadas"
        actionLabel="Nova"
        actionIcon="add"
        onAction={() => navigation.navigate('NoteForm', {})}
        search={<SearchField value={q} onChangeText={setQ} placeholder="Número, cliente, placa..." />}
      >
        <SegmentedFilter options={FILTERS} value={filter} onChange={setFilter} />
      </PageHeader>

      {loading && notes.length === 0 ? (
        <Card>
          <LoadingBlock text="Carregando notas..." />
        </Card>
      ) : null}

      {!loading && notes.length === 0 ? (
        <Card>
          <EmptyState
            icon={filter === 'Arquivadas' ? 'archive-outline' : 'document-text-outline'}
            text={emptyText}
          />
        </Card>
      ) : null}

      {notes.map((n) => {
        const vehicle = n.veiculo_modelo_snapshot || n.veiculo_marca_snapshot || 'Sem veículo';
        const plate = n.veiculo_placa_snapshot ? ` (${n.veiculo_placa_snapshot})` : '';
        const isArchived = n.status === 'Arquivada';
        const isClosed = isArchived || n.status === 'Cancelada';
        const paymentBusy = updatingPaymentIds.has(n.id_nota);
        const paymentStatus = n.status_pagamento || 'A pagar';

        return (
          <Card key={n.id_nota} style={styles.noteCard}>
            <TouchableOpacity
              onPress={() => navigation.navigate('NoteForm', { noteId: n.id_nota })}
              activeOpacity={0.75}
            >
              <View style={styles.cardTop}>
                <View style={styles.cardMain}>
                  <Text style={[typography.caption, { color: theme.blue }]} numberOfLines={1}>
                    {n.numero_nota}
                  </Text>
                  <Text
                    style={[typography.cardTitle, styles.clientName, { color: theme.text }]}
                    numberOfLines={1}
                  >
                    {n.cliente_nome_snapshot || 'Cliente'}
                  </Text>
                </View>
                <View style={styles.priceWrap}>
                  <Text style={[styles.priceValue, { color: theme.text }]} numberOfLines={1}>
                    {moneyBR(n.valor_total)}
                  </Text>
                </View>
              </View>

              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="calendar-outline" size={13} color={theme.muted} />
                  <Text style={[typography.caption, { color: theme.muted }]}>
                    {formatDateBR(n.data_servico)}
                  </Text>
                </View>
                <View style={[styles.metaItem, styles.metaVehicle]}>
                  <Ionicons name="car-outline" size={13} color={theme.muted} />
                  <Text
                    style={[typography.caption, styles.metaTextFlex, { color: theme.muted }]}
                    numberOfLines={1}
                  >
                    {`${vehicle}${plate}`}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            <View style={[styles.cardFooter, { borderTopColor: theme.line }]}>
              <View style={styles.badges}>
                {isArchived ? (
                  <Tag text="Arquivada" tone="gray" />
                ) : isClosed ? (
                  <Tag text={`${n.status} • ${paymentStatus}`} tone={statusTone(n.status)} />
                ) : (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Alterar pagamento da nota ${n.numero_nota || ''}`}
                    accessibilityHint={`Status atual: ${paymentStatus}. Toque para marcar como ${paymentStatus === 'Pago' ? 'A pagar' : 'Pago'}.`}
                    activeOpacity={0.7}
                    disabled={paymentBusy}
                    onPress={() => handlePaymentStatusChange(n)}
                    style={[styles.paymentBtn, paymentBusy && styles.paymentBtnBusy]}
                  >
                    <Tag
                      text={paymentBusy ? 'Atualizando...' : paymentStatus}
                      tone={statusTone(paymentStatus)}
                    />
                    <Ionicons name="swap-horizontal" size={13} color={theme.muted} />
                  </TouchableOpacity>
                )}
              </View>
              <View style={styles.actions}>
                {isArchived ? (
                  <ActionButton
                    title="Restaurar"
                    icon="arrow-undo-outline"
                    tone="blue"
                    style={styles.actionCompact}
                    onPress={() => handleRestore(n)}
                  />
                ) : (
                  <ActionButton
                    title="Arquivar"
                    icon="archive-outline"
                    tone="neutral"
                    style={styles.actionCompact}
                    onPress={() => setDialog({ mode: 'archive', note: n })}
                  />
                )}
                <ActionButton
                  title="Excluir"
                  icon="trash-outline"
                  tone="red"
                  style={styles.actionCompact}
                  onPress={() => setDialog({ mode: 'delete', note: n })}
                />
              </View>
            </View>
          </Card>
        );
      })}

      <ConfirmDialog
        visible={!!dialog}
        title={dialog?.mode === 'delete' ? 'Excluir nota' : 'Arquivar nota'}
        message={
          dialog?.mode === 'delete'
            ? `Deseja excluir permanentemente a nota ${dialog?.note?.numero_nota || ''}? Essa ação não pode ser desfeita.`
            : `Deseja arquivar a nota ${dialog?.note?.numero_nota || ''}? Você poderá encontrá-la e restaurá-la na aba "Arquivadas".`
        }
        confirmLabel={dialog?.mode === 'delete' ? 'Excluir' : 'Arquivar'}
        icon={dialog?.mode === 'delete' ? 'trash-outline' : 'archive-outline'}
        tone={dialog?.mode === 'delete' ? 'danger' : 'info'}
        loading={busy}
        onCancel={() => setDialog(null)}
        onConfirm={handleConfirmDialog}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  noteCard: {
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  cardMain: {
    flex: 1,
  },
  clientName: {
    marginTop: 2,
  },
  priceWrap: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    flexShrink: 0,
    paddingTop: 2,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 1,
  },
  metaVehicle: {
    flex: 1,
    minWidth: 0,
  },
  metaTextFlex: {
    flex: 1,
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
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  paymentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs + 1,
  },
  paymentBtnBusy: {
    opacity: 0.6,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    flexShrink: 0,
  },
  actionCompact: {
    minWidth: 0,
    paddingHorizontal: spacing.sm + 2,
  },
});
