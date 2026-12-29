import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  Screen,
  Card,
  SectionTitle,
  Avatar,
  VehicleThumb,
  Tag,
  InfoLine,
  Input,
  Chip,
  ButtonRow,
  ConfirmDialog,
  PrimaryButton,
  ListRow,
  EmptyState,
  statusTone,
  ErrorBlock,
} from '../components/ui';
import { radius, spacing, sizes, typography } from '../theme';
import { moneyBR, formatDateBR } from '../utils/format';
import { serviceRecords, nextAppointment } from '../utils/history';

export default function ClientDetailScreen({ route, navigation }) {
  const { clientId } = route.params;
  const { data, refresh, refreshing, invoke, flash, theme } = useApp();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [serviceDesc, setServiceDesc] = useState('');
  const [serviceObs, setServiceObs] = useState('');
  const [serviceVehicleId, setServiceVehicleId] = useState('');
  const [savingService, setSavingService] = useState(false);
  const client = (data.clients || []).find((c) => String(c.id) === String(clientId));

  useEffect(() => {
    navigation.setOptions({ title: client?.nome || 'Cliente' });
  }, [client?.nome, navigation]);

  async function handleDelete() {
    if (!client) return;
    setDeleting(true);
    try {
      await invoke('client.delete', { id: client.id }, { successMessage: 'Cliente excluído.' });
      setConfirmOpen(false);
      navigation.goBack();
    } catch (e) {
      flash(e.message || 'Erro ao excluir.', 'error');
    } finally {
      setDeleting(false);
    }
  }

  if (!client) {
    return (
      <Screen>
        <ErrorBlock message="Cliente não encontrado." onRetry={() => refresh()} />
      </Screen>
    );
  }

  const vehicles = client.veiculos || [];
  const notes = client.notes || [];
  const latestService = serviceRecords(client)[0] || null;
  const next = nextAppointment(client);

  function openService() {
    setServiceVehicleId(String(vehicles[0]?.id || ''));
    setServiceDesc('');
    setServiceObs('');
    setServiceOpen(true);
  }

  async function handleSaveService() {
    if (!serviceDesc.trim()) {
      flash('Informe a descrição do atendimento.', 'error');
      return;
    }
    setSavingService(true);
    try {
      await invoke(
        'service.add',
        {
          cliente_id: client.id,
          veiculo_id: serviceVehicleId || null,
          descricao: serviceDesc.trim(),
          observacoes: serviceObs.trim() || null,
        },
        { successMessage: 'Atendimento registrado.' }
      );
      setServiceOpen(false);
      setServiceDesc('');
      setServiceObs('');
    } catch (e) {
      flash(e.message || 'Não foi possível registrar o atendimento.', 'error');
    } finally {
      setSavingService(false);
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
        <View style={styles.profileTop}>
          <Avatar name={client.nome} size={54} />
          <View style={styles.profileMeta}>
            <Text style={[typography.sectionTitle, styles.profileName, { color: theme.text }]} numberOfLines={2}>
              {client.nome}
            </Text>
            <Text style={[typography.rowSubtitle, styles.profilePhone, { color: theme.muted }]}>
              {client.whatsapp || 'Sem WhatsApp'}
            </Text>
          </View>
          <Tag text={client.status || 'Ativo'} tone={statusTone(client.status)} />
        </View>
        <ButtonRow style={styles.profileActions}>
          <PrimaryButton
            title="Editar"
            icon="create-outline"
            variant="secondary"
            onPress={() => navigation.navigate('ClientForm', { client })}
          />
          <PrimaryButton
            title="Excluir"
            icon="trash-outline"
            variant="danger"
            onPress={() => setConfirmOpen(true)}
          />
        </ButtonRow>
      </Card>

      <Card>
        <SectionTitle title="Dados do cliente" />
        <InfoLine label="WhatsApp" value={client.whatsapp} />
        <InfoLine label="Email" value={client.email} />
        <InfoLine label="Endereço" value={client.endereco} />
        <InfoLine label="Observações" value={client.observacoes} />
        <InfoLine label="Cadastro" value={formatDateBR(client.data_cadastro || client.data_criacao)} last />
      </Card>

      <Card>
        <SectionTitle
          title="Atendimentos"
          subtitle="Último serviço e próximo agendamento"
          right={
            <PrimaryButton
              title="Registrar"
              icon="add"
              size="sm"
              variant="secondary"
              style={styles.headerActionBtn}
              onPress={openService}
            />
          }
        />
        <InfoLine
          label="Último serviço realizado"
          value={
            latestService
              ? `${formatDateBR(latestService.data)} · ${latestService.descricao} · ${latestService.origem}`
              : 'Nenhum atendimento registrado'
          }
        />
        <InfoLine
          label="Próximo agendamento"
          value={
            next
              ? `${formatDateBR(next.data)}${next.horario ? ` às ${String(next.horario).slice(0, 5)}` : ''} · ${next.servico_solicitado || 'Agendamento'}`
              : 'Nenhum agendamento futuro'
          }
          last
        />
      </Card>

      <Card>
        <SectionTitle title="Veículos" subtitle={`${vehicles.length} veículo(s)`} />
        {vehicles.length === 0 ? <EmptyState icon="car-outline" text="Nenhum veículo cadastrado." /> : null}
        {vehicles.map((v, idx) => (
          <ListRow
            key={v.id}
            last={idx === vehicles.length - 1}
            leading={<VehicleThumb uri={v.photo} />}
            title={`${v.marca || ''} ${v.modelo || ''}`.trim() || 'Veículo'}
            subtitle={`${v.placa || 'Sem placa'}${v.cor ? ` • ${v.cor}` : ''}${v.ano_modelo ? ` • ${v.ano_modelo}` : ''}`}
            right={(v.principal || v.is_principal) ? <Tag text="Principal" tone="blue" /> : null}
            onPress={() =>
              navigation.navigate('Veículos', {
                screen: 'VehicleDetail',
                params: { vehicleId: v.id, clientId: client.id },
                initial: false,
              })
            }
          />
        ))}
      </Card>

      <Card>
        <SectionTitle
          title="Histórico / notas"
          subtitle="Serviços registrados"
          right={
            <PrimaryButton
              title="Nova nota"
              variant="secondary"
              size="sm"
              icon="add"
              style={styles.headerActionBtn}
              onPress={() =>
                navigation.navigate('Notas', {
                  screen: 'NoteForm',
                  params: { preselectClientId: client.id },
                  initial: false,
                })
              }
            />
          }
        />
        {notes.length === 0 ? <EmptyState icon="document-text-outline" text="Sem notas para este cliente." /> : null}
        {notes.map((n, idx) => (
          <ListRow
            key={n.id_nota}
            last={idx === notes.length - 1}
            title={`${n.numero_nota} • ${moneyBR(n.valor_total)}`}
            subtitle={`${formatDateBR(n.data_servico)} • ${n.veiculo_marca || ''} ${n.veiculo_modelo || ''} ${n.veiculo_placa ? `(${n.veiculo_placa})` : ''}`}
            right={<Tag text={n.status_pagamento || 'A pagar'} tone={statusTone(n.status_pagamento)} />}
            onPress={() =>
              navigation.navigate('Notas', {
                screen: 'NoteForm',
                params: { noteId: n.id_nota },
                initial: false,
              })
            }
          />
        ))}
      </Card>

      <Modal
        visible={serviceOpen}
        transparent
        animationType="fade"
        onRequestClose={savingService ? undefined : () => setServiceOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={savingService ? undefined : () => setServiceOpen(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
            onPress={(e) => e.stopPropagation?.()}
          >
            <Text style={[typography.sectionTitle, styles.modalTitle, { color: theme.text }]}>
              Registrar atendimento
            </Text>
            <Text style={[typography.body, styles.modalMessage, { color: theme.muted }]}>
              Cliente: {client.nome}
            </Text>
            {vehicles.length > 1 ? (
              <>
                <Text style={[typography.label, styles.fieldLabel, { color: theme.muted }]}>
                  Veículo
                </Text>
                <View style={styles.chipRow}>
                  {vehicles.map((v) => (
                    <Chip
                      key={v.id}
                      label={`${v.marca || ''} ${v.modelo || ''}`.trim() || v.placa || 'Veículo'}
                      selected={String(serviceVehicleId) === String(v.id)}
                      onPress={() => setServiceVehicleId(String(v.id))}
                    />
                  ))}
                </View>
              </>
            ) : null}
            <Input
              label="Descrição do atendimento *"
              value={serviceDesc}
              onChangeText={setServiceDesc}
              placeholder="Ex.: Troca de óleo, revisão..."
              multiline
            />
            <Input
              label="Observações"
              value={serviceObs}
              onChangeText={setServiceObs}
              placeholder="Detalhes opcionais"
              multiline
            />
            <ButtonRow style={styles.modalActions}>
              <PrimaryButton
                title="Cancelar"
                variant="secondary"
                disabled={savingService}
                onPress={() => setServiceOpen(false)}
              />
              <PrimaryButton
                title={savingService ? 'Salvando...' : 'Salvar'}
                icon="checkmark"
                loading={savingService}
                disabled={savingService}
                onPress={handleSaveService}
              />
            </ButtonRow>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialog
        visible={confirmOpen}
        title="Excluir cliente"
        message={`Deseja excluir o cliente ${client.nome}?`}
        confirmLabel="Excluir"
        icon="trash-outline"
        loading={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileMeta: {
    flex: 1,
  },
  profileName: {
    fontSize: 19,
  },
  profilePhone: {
    marginTop: 3,
  },
  profileActions: {
    marginTop: spacing.lg,
  },
  headerActionBtn: {
    minWidth: sizes.headerBtnMinWidth,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.sm,
  },
  fieldLabel: {
    marginBottom: spacing.xs,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.xl,
  },
  modalTitle: {
    marginBottom: spacing.xs,
  },
  modalMessage: {
    marginBottom: spacing.lg,
  },
  modalActions: {
    marginTop: spacing.xs,
  },
});
