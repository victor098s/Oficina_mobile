import React, { useMemo, useState } from 'react';
import { RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  Screen,
  PageHeader,
  Card,
  SearchField,
  ListRow,
  VehicleThumb,
  EmptyState,
} from '../components/ui';

export default function VehiclesScreen({ navigation }) {
  const { data, refreshing, refresh, theme } = useApp();
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = data.vehicles || [];
    if (!term) return list;
    return list.filter((v) =>
      `${v.marca || ''} ${v.modelo || ''} ${v.placa || ''} ${v.proprietario || ''}`
        .toLowerCase()
        .includes(term)
    );
  }, [data.vehicles, q]);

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
        subtitle="Gerencie os veículos cadastrados"
        search={<SearchField value={q} onChangeText={setQ} placeholder="Marca, modelo, placa, cliente..." />}
      />

      <Card>
        {rows.length === 0 ? <EmptyState icon="car-outline" text="Nenhum veículo encontrado." /> : null}
        {rows.map((v, idx) => (
          <ListRow
            key={v.id}
            last={idx === rows.length - 1}
            onPress={() => navigation.navigate('VehicleDetail', { vehicleId: v.id, clientId: v.cliente_id })}
            leading={<VehicleThumb uri={v.photo} />}
            title={`${v.marca || ''} ${v.modelo || ''}`.trim() || 'Veículo'}
            subtitle={`${v.placa || 'Sem placa'} • ${v.proprietario || 'Sem cliente'}`}
            right={<Ionicons name="chevron-forward" size={18} color={theme.muted} />}
          />
        ))}
      </Card>
    </Screen>
  );
}
