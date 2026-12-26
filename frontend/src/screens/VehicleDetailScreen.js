import React, { useState } from 'react';
import { View, Text, Image, RefreshControl, Platform, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import {
  Screen,
  Card,
  SectionTitle,
  InfoLine,
  EmptyState,
  ListRow,
  Tag,
  ButtonRow,
  statusTone,
  PrimaryButton,
} from '../components/ui';
import { radius, spacing, typography } from '../theme';
import { formatDateBR } from '../utils/format';
import { vehicleHistory, vehicleTarefas } from '../utils/history';
import { apiInvoke } from '../api/client';

export default function VehicleDetailScreen({ route, navigation }) {
  const { vehicleId } = route.params || {};
  const { data, refresh, refreshing, theme, flash } = useApp();
  const [photoBusy, setPhotoBusy] = useState(false);
  const vehicle = (data.vehicles || []).find((v) => String(v.id) === String(vehicleId));
  const client = (data.clients || []).find((c) => String(c.id) === String(vehicle?.cliente_id));
  const history = vehicleHistory(vehicle, client);
  const tarefas = vehicleTarefas(vehicle, client);

  async function readAssetBase64(asset) {
    if (asset?.base64) return asset.base64;
    if (Platform.OS !== 'web') return '';
    const file = asset?.file || null;
    const uri = asset?.uri || '';
    if (!file && !uri) return '';
    const blob = file || (await (await fetch(uri)).blob());
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
      reader.onload = () => {
        const result = String(reader.result || '');
        resolve(result.includes(',') ? result.split(',')[1] : result);
      };
      reader.readAsDataURL(blob);
    });
  }

  async function savePhoto(asset) {
    let base64 = '';
    try {
      base64 = await readAssetBase64(asset);
    } catch {
      base64 = '';
    }
    if (!base64) {
      flash('Não foi possível ler a imagem selecionada.', 'error');
      return;
    }
    setPhotoBusy(true);
    try {
      const isWebFile = Platform.OS === 'web';
      const mimeType = isWebFile ? asset?.mimeType || 'image/jpeg' : 'image/jpeg';
      const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
      // On native platforms ImagePicker returns JPEG data whenever base64 is requested,
      // regardless of the original gallery filename (which may be HEIC or PNG).
      await apiInvoke('vehicle.setPhoto', {
        id: vehicle.id,
        imageBase64: base64,
        mimeType,
        filename: isWebFile && asset?.fileName ? asset.fileName : `veiculo-${vehicle.id}.${ext}`,
      });
      await refresh({ silent: true, suppressFlash: true });
      flash('Foto do veículo atualizada.');
    } catch (e) {
      flash(e.message || 'Não foi possível salvar a foto.', 'error');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function pickFromGallery() {
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          flash('Permita o acesso à galeria para escolher uma foto.', 'error');
          return;
        }
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
        base64: true,
      });
      if (result.canceled) return;
      await savePhoto(result.assets?.[0]);
    } catch (e) {
      flash(e.message || 'Não foi possível abrir a galeria.', 'error');
    }
  }

  async function takePhoto() {
    try {
      if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          flash('Permita o acesso à câmera para tirar uma foto.', 'error');
          return;
        }
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.7,
        base64: true,
      });
      if (result.canceled) return;
      await savePhoto(result.assets?.[0]);
    } catch (e) {
      flash(e.message || 'Não foi possível abrir a câmera.', 'error');
    }
  }

  if (!vehicle) {
    return (
      <Screen>
        <Card>
          <EmptyState icon="car-outline" text="Veículo não encontrado." />
        </Card>
      </Screen>
    );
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
        {vehicle.photo ? (
          <Image
            source={{ uri: vehicle.photo }}
            style={[styles.heroPhoto, { backgroundColor: theme.surface2 }]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.heroPlaceholder,
              { backgroundColor: theme.surface2, borderColor: theme.line },
            ]}
          >
            <Ionicons name="car-sport-outline" size={48} color={theme.muted} />
            <Text style={[typography.rowSubtitle, styles.placeholderText, { color: theme.muted }]}>
              Sem foto
            </Text>
          </View>
        )}

        <Text style={[typography.heroTitle, styles.vehicleTitle, { color: theme.text }]}>
          {`${vehicle.marca || ''} ${vehicle.modelo || ''}`.trim() || 'Veículo'}
        </Text>
        <Text style={[typography.body, styles.vehiclePlate, { color: theme.muted }]}>
          {vehicle.placa || 'Sem placa'}
        </Text>

        <ButtonRow style={styles.photoActions}>
          <PrimaryButton
            title={photoBusy ? 'Salvando...' : 'Tirar foto'}
            icon="camera-outline"
            onPress={takePhoto}
            disabled={photoBusy}
            loading={photoBusy}
          />
          <PrimaryButton
            title="Galeria"
            icon="image-outline"
            variant="secondary"
            onPress={pickFromGallery}
            disabled={photoBusy}
          />
        </ButtonRow>

        <PrimaryButton
          title="Ver cliente"
          variant="secondary"
          icon="person-outline"
          style={styles.clientBtn}
          onPress={() =>
            navigation.navigate('Clientes', {
              screen: 'ClientDetail',
              params: { clientId: vehicle.cliente_id },
              initial: false,
            })
          }
        />
      </Card>

      <Card>
        <SectionTitle title="Detalhes" />
        <InfoLine label="Proprietário" value={vehicle.proprietario} />
        <InfoLine label="Marca" value={vehicle.marca} />
        <InfoLine label="Modelo" value={vehicle.modelo} />
        <InfoLine label="Placa" value={vehicle.placa} />
        <InfoLine label="Cor" value={vehicle.cor} />
        <InfoLine label="Ano fabricação" value={vehicle.ano_fabricacao} />
        <InfoLine label="Ano modelo" value={vehicle.ano_modelo} />
        <InfoLine
          label="Quilometragem"
          value={vehicle.quilometragem ? `${vehicle.quilometragem} km` : ''}
          last
        />
      </Card>

      <Card>
        <SectionTitle title="Histórico do veículo" subtitle="Notas de serviço e atendimentos" />
        {history.length === 0 ? (
          <EmptyState icon="document-text-outline" text="Nenhum serviço registrado para este veículo." />
        ) : null}
        {history.map((item, idx) => (
          <ListRow
            key={item.key}
            last={idx === history.length - 1}
            title={`${item.kind} • ${item.titulo}`}
            subtitle={`${formatDateBR(item.data)}${item.detalhe ? ` • ${item.detalhe}` : ''}`}
            right={
              item.id_nota != null ? (
                <Tag text="Nota" tone="blue" />
              ) : (
                <Tag text="Atendimento" tone="green" />
              )
            }
            onPress={
              item.id_nota != null
                ? () =>
                    navigation.navigate('Notas', {
                      screen: 'NoteForm',
                      params: { noteId: item.id_nota },
                      initial: false,
                    })
                : undefined
            }
          />
        ))}
      </Card>

      <Card>
        <SectionTitle title="Serviços do veículo" subtitle={`${tarefas.length} serviço(s)`} />
        {tarefas.length === 0 ? (
          <EmptyState icon="construct-outline" text="Nenhum serviço vinculado a este veículo." />
        ) : null}
        {tarefas.map((t, idx) => (
          <ListRow
            key={t.id}
            last={idx === tarefas.length - 1}
            title={t.nome || 'Serviço'}
            subtitle={`${t.status || 'A fazer'}${t.data_prevista ? ` • Previsão: ${formatDateBR(t.data_prevista)}` : ''}${t.responsavel ? ` • ${t.responsavel}` : ''}`}
            right={<Tag text={t.status || 'A fazer'} tone={statusTone(t.status)} />}
          />
        ))}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroPhoto: {
    width: '100%',
    height: 196,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  heroPlaceholder: {
    width: '100%',
    height: 164,
    borderRadius: radius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    marginTop: spacing.xs + 2,
  },
  vehicleTitle: {
    fontSize: 22,
  },
  vehiclePlate: {
    marginTop: 2,
  },
  photoActions: {
    marginTop: spacing.lg,
  },
  clientBtn: {
    marginTop: spacing.sm,
  },
});
