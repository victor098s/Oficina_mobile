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
import {
  getApiBaseUrl,
  getApiToken,
  isElectronApiAvailable,
  saveApiConfiguration,
  testConnection,
} from '../api/client';

export default function SettingsScreen() {
  const { refresh, refreshing, error, flash, data, invoke, theme } = useApp();
  const [testing, setTesting] = React.useState(false);
  const [apiUrl, setApiUrl] = React.useState(getApiBaseUrl());
  const [apiToken, setApiToken] = React.useState(getApiToken());
  const [savingApi, setSavingApi] = React.useState(false);
  const usingElectronApi = isElectronApiAvailable();
  const settings = data?.settings || {};

  async function handleTest() {
    setTesting(true);
    try {
      await testConnection();
      flash('Conexão funcionando. Os dados já podem ser atualizados.');
    } catch (e) {
      Alert.alert('Não foi possível verificar', e.message || 'Confira sua conexão e tente novamente.');
    } finally {
      setTesting(false);
    }
  }

  async function saveApi() {
    if (savingApi) return;
    setSavingApi(true);
    try {
      await saveApiConfiguration({ baseUrl: apiUrl, token: apiToken });
      flash('Conexão da oficina salva. Verificando servidor...');
      try {
        await testConnection();
        flash('Conexão funcionando. Os dados já podem ser atualizados.');
        await refresh({ silent: true, suppressFlash: true });
      } catch (e) {
        Alert.alert(
          'Conexão salva, servidor indisponível',
          e.message || 'Verifique o backend e a rede Wi-Fi.'
        );
      }
    } catch (e) {
      Alert.alert('Não foi possível salvar', e.message || 'Confira os dados da conexão.');
    } finally {
      setSavingApi(false);
    }
  }

  async function saveTheme(nextTheme) {
    try {
      await invoke('settings.save', { theme: nextTheme }, { successMessage: 'Tema atualizado.' });
    } catch {
      flash('Não foi possível atualizar o tema.', 'error');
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
        subtitle="Gerencie as informações da oficina e personalize a aparência do sistema."
      />

      <WorkshopProfileCard
        key={`${settings.nome_oficina || ''}|${settings.cidade || ''}|${settings.endereco || ''}|${settings.whatsapp || ''}|${settings.instagram || ''}|${settings.horario || ''}`}
        settings={settings}
        invoke={invoke}
        flash={flash}
      />

      <Card>
        <SectionTitle title="Preferências regionais" subtitle="Formatos usados nos registros da oficina" />
        <InfoLine label="Idioma" value="Português (Brasil)" />
        <InfoLine label="Moeda" value="Real brasileiro (R$)" />
        <InfoLine label="Formato de data" value="Dia / mês / ano" last />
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
        <SectionTitle
          title="Conexão e dados"
          subtitle={
            usingElectronApi
              ? 'Conectado à API local que lê e grava no SQLite do projeto Electron.'
              : 'Conecte-se à API do projeto Electron para acessar os dados do SQLite.'
          }
        />
        {usingElectronApi ? (
          <InfoLine label="API local" value={getApiBaseUrl()} last />
        ) : (
          <>
            <Input
              label="URL da API"
              value={apiUrl}
              onChangeText={setApiUrl}
              placeholder="http://192.168.0.100:3333"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Input
              label="Token de autenticação"
              value={apiToken}
              onChangeText={setApiToken}
              placeholder="Informe o token configurado no backend"
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </>
        )}
        <ButtonRow>
          {!usingElectronApi ? (
            <PrimaryButton
              title={savingApi ? 'Salvando...' : 'Salvar conexão'}
              onPress={saveApi}
              disabled={savingApi}
              loading={savingApi}
              icon="save-outline"
            />
          ) : null}
          <PrimaryButton
            title={testing ? 'Verificando...' : 'Verificar conexão'}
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

      {error ? (
        <ErrorBlock
          message="Não foi possível carregar as informações agora. Confira sua conexão e tente novamente."
          onRetry={() => refresh({ suppressFlash: true })}
        />
      ) : null}

    </Screen>
  );
}

function WorkshopProfileCard({ settings, invoke, flash }) {
  const [nomeOficina, setNomeOficina] = React.useState(settings.nome_oficina || 'Oficina JR');
  const [cidade, setCidade] = React.useState(settings.cidade || '');
  const [endereco, setEndereco] = React.useState(settings.endereco || '');
  const [whatsapp, setWhatsapp] = React.useState(settings.whatsapp || '');
  const [instagram, setInstagram] = React.useState(settings.instagram || '');
  const [horario, setHorario] = React.useState(settings.horario || '');
  const [saving, setSaving] = React.useState(false);

  async function saveProfile() {
    if (saving) return;
    setSaving(true);
    try {
      await invoke(
        'settings.save',
        { nome_oficina: nomeOficina, cidade, endereco, whatsapp, instagram, horario },
        { successMessage: 'Dados da oficina salvos.' }
      );
    } catch {
      flash('Não foi possível salvar os dados da oficina.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <SectionTitle title="Perfil da oficina" subtitle="Informações usadas nos documentos da oficina" />
      <Input label="Nome comercial" value={nomeOficina} onChangeText={setNomeOficina} />
      <Input
        label="Cidade"
        value={cidade}
        onChangeText={setCidade}
        placeholder="Informe a cidade"
      />
      <Input
        label="Endereço"
        value={endereco}
        onChangeText={setEndereco}
        placeholder="Rua, número, bairro"
      />
      <Input
        label="WhatsApp"
        value={whatsapp}
        onChangeText={setWhatsapp}
        placeholder="(00) 00000-0000"
        keyboardType="phone-pad"
      />
      <Input
        label="Instagram"
        value={instagram}
        onChangeText={setInstagram}
        placeholder="@oficina"
        autoCapitalize="none"
      />
      <Input
        label="Horário de atendimento"
        value={horario}
        onChangeText={setHorario}
        placeholder="Informe os dias e horários"
      />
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
