import React, { useMemo, useState } from "react";
import { View, Text, RefreshControl, StyleSheet } from "react-native";
import { useApp } from "../context/AppContext";
import {
  Screen,
  PageHeader,
  Card,
  SearchField,
  ListRow,
  Tag,
  statusTone,
  EmptyState,
} from "../components/ui";
import { spacing, typography } from "../theme";
import { formatDateBR } from "../utils/format";
import { serviceRecords, nextAppointment } from "../utils/history";

export default function ClientsScreen({ navigation }) {
  const { data, refresh, refreshing, theme } = useApp();
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = data.clients || [];
    if (!term) return list;
    return list.filter((c) => {
      const hay =
        `${c.nome || ""} ${c.whatsapp || ""} ${c.email || ""} ${(c.veiculos || []).map((v) => `${v.placa} ${v.modelo} ${v.marca}`).join(" ")}`.toLowerCase();
      return hay.includes(term);
    });
  }, [data.clients, q]);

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
        subtitle="Gerencie os clientes da oficina"
        actionLabel="Novo"
        actionIcon="add"
        onAction={() => navigation.navigate("ClientForm", {})}
        search={
          <SearchField
            value={q}
            onChangeText={setQ}
            placeholder="Nome, WhatsApp, email, placa..."
          />
        }
      />

      <Card>
        {rows.length === 0 ? (
          <EmptyState icon="people-outline" text="Nenhum cliente encontrado." />
        ) : null}
        {rows.map((c, idx) => {
          const lastService = serviceRecords(c)[0] || null;
          const next = nextAppointment(c);
          return (
            <ListRow
              key={c.id}
              last={idx === rows.length - 1}
              onPress={() =>
                navigation.navigate("ClientDetail", { clientId: c.id })
              }
              title={c.nome}
              subtitle={`${c.whatsapp || "Sem WhatsApp"}${c.email ? ` • ${c.email}` : ""}${c.veiculo?.placa ? ` • ${c.veiculo.placa}` : ""}`}
              right={
                <View style={styles.rowRight}>
                  <Tag text={c.status || "Ativo"} tone={statusTone(c.status)} />
                  <Text style={[typography.micro, { color: theme.muted }]}>
                    {(c.veiculos || []).length} veículo(s)
                  </Text>
                </View>
              }
            />
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowRight: {
    alignItems: "flex-end",
    gap: spacing.xs,
  },
});
