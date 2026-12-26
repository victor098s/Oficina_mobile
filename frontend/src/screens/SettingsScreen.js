import React from 'react';
import { View, Text, Alert, RefreshControl, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  Screen,
  PageHeader,
  Card,
  SectionTitle,
  InfoLine,
  Input,
  ButtonRow,
  ErrorBlock,
  PrimaryButton,
} from '../components/ui';
import { radius, spacing, typography } from '../theme';
import { testConnection, getApiBaseUrl } from '../api/client';

export default function SettingsScreen() {
  const { refresh, refreshing, error, flash, data, invoke, theme } = useApp();
  const [testing, setTesting] = React.useState(false);
  const settings = data?.settings || {};

  async function handleTest() {
    setTesting(true);
    try {
      const res = await testConnection();
      flash(`Conectado: ${res.service || 'API OK'}`);
    } catch (e) {
      Alert.alert('Falha na conexão', e.message || 'Não foi possível conectar ao backend.');
    } finally {
      setTesting(false);
    }
  }

  async function saveTheme(nextTheme) {
    try {
      await invoke('settings.save', { theme: nextTheme }, { successMessage: 'Tema atualizado.' });
    } catch (e) {
      flash(e.message || 'Não foi possível salvar o tema.', 'error');
    }
  }

  const currentTheme = settings.theme || 'dark';

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => refresh({ refreshing: true, silent: true, suppressFlash: true })}
          tintColor={theme.tabActive}
        />
      }
    >
      <PageHeader
        subtitle="Consulte os dados da oficina e personalize a aparência do sistema."
      />

      <WorkshopProfileCard
        key={`${settings.nome_oficina || ''}|${settings.cidade || ''}|${settings.horario || ''}`}
        settings={settings}
        invoke={invoke}
        flash={flash}
      />

      <Card>
        <SectionTitle title="Conta em uso" subtitle="Informações de acesso ao espaço de trabalho" />
        <InfoLine label="Usuário" value="Júnior Almeida" />
        <InfoLine label="Permissão" value="Gerente Técnico / Administrador" />
        <InfoLine label="Idioma" value="Português (Brasil)" last />
      </Card>

      <Card>
        <SectionTitle title="Aparência do sistema" subtitle="Escolha o tema visual exibido na oficina" />
        <ButtonRow>
          <ThemeOption
            theme={theme}
            icon="moon-outline"
            title="Tema escuro"
            desc="Superfícies em grafite"
            active={currentTheme !== 'light'}
            onPress={() => saveTheme('dark')}
          />
          <ThemeOption
            theme={theme}
            icon="sunny-outline"
            title="Tema claro"
            desc="Fundo claro e elegante"
            active={currentTheme === 'light'}
            onPress={() => saveTheme('light')}
          />
        </ButtonRow>
      </Card>

      <Card>
        <SectionTitle title="Conexão com a API" subtitle="Backend no Render + PostgreSQL" />
        <InfoLine label="URL da API" value={getApiBaseUrl()} last />
        <Text style={[typography.sectionSubtitle, styles.connHint, { color: theme.muted }]}>
          A comunicação é feita com o backend configurado (padrão: Render). Use EXPO_PUBLIC_API_URL para apontar para outro endereço, como o backend local.
        </Text>
        <ButtonRow>
          <PrimaryButton
            title={testing ? 'Testando...' : 'Testar conexão'}
            onPress={handleTest}
            disabled={testing}
            loading={testing}
            icon="wifi-outline"
          />
          <PrimaryButton
            title="Atualizar dados"
            onPress={() => refresh({ refreshing: true, silent: true, suppressFlash: true })}
            variant="secondary"
            icon="refresh-outline"
          />
        </ButtonRow>
      </Card>

      {error ? <ErrorBlock message={error} onRetry={() => refresh({ suppressFlash: true })} /> : null}

      <Card>
        <SectionTitle
          title="Dados"
          subtitle="No mobile os dados ficam no servidor PostgreSQL."
        />
        <InfoLine label="Banco de dados" value="PostgreSQL (local ou Neon)" />
        <InfoLine
          label="Imagens/documentos"
          value="Fotos dos veículos no PostgreSQL; documentos em backend/storage"
          last
        />
      </Card>
    </Screen>
  );
}

function WorkshopProfileCard({ settings, invoke, flash }) {
  const [nomeOficina, setNomeOficina] = React.useState(settings.nome_oficina || 'Oficina JR');
  const [cidade, setCidade] = React.useState(settings.cidade || 'São Paulo, SP');
  const [horario, setHorario] = React.useState(settings.horario || 'Segunda a sexta - 08:00 às 17:00');
  const [saving, setSaving] = React.useState(false);

  async function saveProfile() {
    if (saving) return;
    setSaving(true);
    try {
      await invoke(
        'settings.save',
        { nome_oficina: nomeOficina, cidade, horario },
        { successMessage: 'Dados da oficina salvos.' }
      );
    } catch (e) {
      flash(e.message || 'Não foi possível salvar.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <SectionTitle title="Perfil da oficina" subtitle="Dados exibidos no ambiente de gestão" />
      <Input label="Nome comercial" value={nomeOficina} onChangeText={setNomeOficina} />
      <Input label="Cidade" value={cidade} onChangeText={setCidade} />
      <Input label="Horário de atendimento" value={horario} onChangeText={setHorario} />
      <InfoLine label="Fuso horário" value="Horário de Brasília - UTC-3" last />
      <View style={styles.cardFooter}>
        <PrimaryButton
          title={saving ? 'Salvando...' : 'Salvar dados da oficina'}
          icon="save-outline"
          onPress={saveProfile}
          disabled={saving}
          loading={saving}
        />
      </View>
    </Card>
  );
}

function ThemeOption({ theme, icon, title, desc, active, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={[
        styles.themeOption,
        {
          backgroundColor: active ? theme.blueSoft : theme.surface2,
          borderColor: active ? theme.blue : theme.line,
        },
      ]}
    >
      <Ionicons name={icon} size={20} color={active ? theme.blue : theme.muted} />
      <Text style={[typography.rowTitle, styles.themeTitle, { color: theme.text }]}>{title}</Text>
      <Text style={[typography.caption, styles.themeDesc, { color: theme.muted }]}>{desc}</Text>
      <Text style={[typography.buttonSm, styles.themeState, { color: active ? theme.blue : theme.muted }]}>
        {active ? 'Ativo' : 'Selecionar'}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardFooter: {
    marginTop: spacing.md,
  },
  connHint: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  themeOption: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 126,
    justifyContent: 'space-between',
  },
  themeTitle: {
    marginTop: spacing.sm,
  },
  themeDesc: {
    marginTop: spacing.xxs,
    lineHeight: 16,
  },
  themeState: {
    marginTop: spacing.sm,
  },
});
