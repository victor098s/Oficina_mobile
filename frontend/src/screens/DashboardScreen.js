import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  Screen,
  Card,
  StatGrid,
  StatCard,
  SectionTitle,
  ListRow,
  Tag,
  statusTone,
  LoadingBlock,
  ErrorBlock,
  EmptyState,
  PrimaryButton,
} from '../components/ui';
import { RevenueChart, ServicesChartCard } from '../components/RevenueChart';
import { radius, spacing, sizes, typography, getShadow } from '../theme';
import { formatDateBR, moneyBR } from '../utils/format';
import { apiInvoke } from '../api/client';

function currentMonthISO() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function DashboardScreen({ navigation }) {
  const { data, loading, error, refresh, refreshing, theme } = useApp();
  const insets = useSafeAreaInsets();
  const [revenueRange, setRevenueRange] = useState('1a');
  const [servicesMonth, setServicesMonth] = useState(currentMonthISO);
  const [services, setServices] = useState({ current_total: 0, previous_total: 0, weeks: [] });

  useFocusEffect(
    useCallback(() => {
      refresh({ silent: true, suppressFlash: true });
    }, [refresh])
  );

  useEffect(() => {
    let active = true;
    apiInvoke('dashboard.services', { month: servicesMonth })
      .then((result) => {
        if (active && result) setServices(result);
      })
      .catch(() => {
        if (active) setServices({ current_total: 0, previous_total: 0, weeks: [] });
      });
    return () => {
      active = false;
    };
  }, [servicesMonth, data]);

  const d = data.dashboard || {};
  const name = data?.settings?.nome_oficina || 'Oficina JR';
  const upcoming = (d.upcoming || []).slice(0, 6);
  const paymentNotes = d.paymentNotes || [];

  if (loading && !data.clients.length) {
    return (
      <Screen scroll={false} style={styles.initialLoadingScreen}>
        <LoadingBlock text="Carregando painel..." style={styles.initialLoadingBlock} />
      </Screen>
    );
  }

  return (
    <Screen
      contentContainerStyle={{ paddingTop: spacing.lg + insets.top }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => refresh({ refreshing: true, silent: true })}
          tintColor={theme.tabActive}
        />
      }
    >
      <View
        style={[
          styles.hero,
          {
            backgroundColor: theme.heroBg,
            ...getShadow(theme, 'card'),
          },
        ]}
      >
        <View style={styles.heroTextWrap}>
          <Text style={[styles.heroEyebrow, { color: theme.heroEyebrow }]}>Painel da oficina</Text>
          <Text style={[typography.heroTitle, styles.heroTitle]}>{name}</Text>
          <Text style={[styles.heroSub, { color: theme.heroSub }]}>
            Resumo da oficina em tempo real
          </Text>
        </View>
        <View style={[styles.heroIconWrap, { backgroundColor: theme.heroIconBg }]}>
          <Ionicons name="speedometer-outline" size={28} color="#FFFFFF" />
        </View>
      </View>

      {error ? <ErrorBlock message={error} onRetry={() => refresh()} /> : null}

      <StatGrid>
        <StatCard label="Clientes ativos" value={d.clients} icon="people-outline" sub="Base cadastrada" />
        <StatCard label="Veículos" value={d.vehicles} icon="car-outline" sub="Cadastrados" />
        <StatCard label="Agendamentos" value={d.appointments} icon="calendar-outline" sub="Próximos 7 dias" />
        <StatCard label="Serviços em aberto" value={d.openTasks} icon="construct-outline" sub="A fazer / execução" />
      </StatGrid>

      <RevenueChart
        rows={d.revenue || []}
        range={revenueRange}
        setRange={setRevenueRange}
      />

      <ServicesChartCard
        services={services}
        month={servicesMonth}
        onChangeMonth={setServicesMonth}
      />

      <Card>
        <SectionTitle
          title="Próximos atendimentos"
          subtitle="Agenda mais próxima"
          right={
            <PrimaryButton
              title="Agenda"
              variant="secondary"
              size="sm"
              style={styles.sectionBtn}
              onPress={() => navigation.navigate('Agenda')}
            />
          }
        />
        {upcoming.length === 0 ? (
          <EmptyState icon="calendar-outline" text="Nenhum atendimento próximo." />
        ) : (
          upcoming.map((a, idx) => (
            <ListRow
              key={a.id}
              last={idx === upcoming.length - 1}
              title={a.cliente || 'Cliente'}
              subtitle={`${formatDateBR(a.data)} ${a.horario?.slice(0, 5) || ''} • ${a.servico_solicitado || 'Serviço'}${a.veiculo ? ` • ${a.veiculo}` : ''}`}
              right={<Tag text={a.status || 'Agendado'} tone={statusTone(a.status)} />}
            />
          ))
        )}
      </Card>

      <Card>
        <SectionTitle
          title="Status de pagamento"
          subtitle="Notas recentes"
          right={
            <PrimaryButton
              title="Notas"
              variant="secondary"
              size="sm"
              style={styles.sectionBtn}
              onPress={() => navigation.navigate('Notas')}
            />
          }
        />
        {paymentNotes.length === 0 ? (
          <EmptyState icon="document-text-outline" text="Nenhuma nota recente." />
        ) : (
          paymentNotes.map((n, idx) => (
            <ListRow
              key={n.id_nota}
              last={idx === paymentNotes.length - 1}
              title={`${n.numero_nota} • ${n.cliente}`}
              subtitle={`${formatDateBR(n.data_servico)} • ${moneyBR(n.valor_total)}`}
              right={<Tag text={n.status_pagamento || 'A pagar'} tone={statusTone(n.status_pagamento)} />}
            />
          ))
        )}
      </Card>

      <Card>
        <SectionTitle title="Acesso rápido" subtitle="Ações comuns do dia a dia" />
        <View style={styles.quickRow}>
          <QuickAction
            theme={theme}
            icon="person-add-outline"
            label="Novo cliente"
            onPress={() => navigation.navigate('Clientes', { screen: 'ClientForm', params: {}, initial: false })}
          />
          <QuickAction
            theme={theme}
            icon="calendar-outline"
            label="Agendar"
            onPress={() => navigation.navigate('Agenda', { screen: 'AppointmentForm', params: {}, initial: false })}
          />
          <QuickAction
            theme={theme}
            icon="construct-outline"
            label="Serviço"
            onPress={() => navigation.navigate('Serviços', { screen: 'TaskForm', params: {}, initial: false })}
          />
        </View>
      </Card>
    </Screen>
  );
}

function QuickAction({ theme, icon, label, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={[
        styles.quickTile,
        {
          backgroundColor: theme.surface2,
          borderColor: theme.line,
        },
      ]}
    >
      <View style={[styles.quickIconBox, { backgroundColor: theme.blueSoft }]}>
        <Ionicons name={icon} size={18} color={theme.blue} />
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
        style={[typography.buttonSm, { color: theme.secondaryText }]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  initialLoadingScreen: {
    padding: 0,
  },
  initialLoadingBlock: {
    flex: 1,
    justifyContent: 'center',
  },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.xl,
    marginBottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  heroTextWrap: {
    flex: 1,
    paddingRight: spacing.md,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: '#FFFFFF',
  },
  heroSub: {
    marginTop: spacing.xs + 2,
    fontSize: 13,
    lineHeight: 18,
  },
  heroIconWrap: {
    width: sizes.iconBoxLg,
    height: sizes.iconBoxLg,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBtn: {
    minWidth: sizes.actionBtnMinWidth,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  quickTile: {
    flex: 1,
    minWidth: 0,
    minHeight: 84,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs + 2,
  },
  quickIconBox: {
    width: sizes.iconBoxMd,
    height: sizes.iconBoxMd,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
