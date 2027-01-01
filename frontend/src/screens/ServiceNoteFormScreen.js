import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useApp } from "../context/AppContext";
import {
  Screen,
  Card,
  SectionTitle,
  FieldLabel,
  Input,
  ButtonRow,
  ConfirmDialog,
  HelperBox,
  PrimaryButton,
  Chip,
  LoadingBlock,
} from "../components/ui";
import DateInput from "../components/DateInput";
import { radius, spacing, typography } from "../theme";
import { todayISO, moneyBR } from "../utils/format";
import { apiInvoke } from "../api/client";

import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";

function toNum(v) {
  const n = Number(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

const EMPTY = {
  id_nota: null,
  id_cliente: "",
  id_veiculo: "",
  cliente_nome: "",
  veiculo_marca: "",
  veiculo_modelo: "",
  veiculo_placa: "",
  veiculo_cor: "",
  veiculo_ano_fabricacao: "",
  veiculo_ano_modelo: "",
  veiculo_quilometragem: "",
  data_servico: todayISO(),
  descricao_servico: "",
  pecas_utilizadas: "",
  valor_pecas: "0",
  valor_mao_obra: "0",
  observacoes: "",
  responsavel: "",
  status: "Emitida",
  status_pagamento: "A pagar",
};
const EMPTY_CLIENTS = [];

export default function ServiceNoteFormScreen({ route, navigation }) {
  const noteId = route.params?.noteId;
  const { data, flash, refresh, theme } = useApp();
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const clients = data.clients || EMPTY_CLIENTS;
  const [loading, setLoading] = useState(!!noteId);
  const [saving, setSaving] = useState(false);
  const saveInProgress = useRef(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [clientQuery, setClientQuery] = useState("");

  // Gemini/IA
  const [showAi, setShowAi] = useState(false);
  const [aiTab, setAiTab] = useState("text");
  const [aiText, setAiText] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState(null);
  const [geminiStatus, setGeminiStatus] = useState({
    configured: true,
    model: "",
  });
  const [recording, setRecording] = useState(null);
  const [recordingUri, setRecordingUri] = useState("");
  const [recordingMime, setRecordingMime] = useState("audio/m4a");

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!noteId) return;
      setLoading(true);
      try {
        const n = await apiInvoke("nota.get", { id_nota: Number(noteId) });
        if (!mounted || !n) return;
        setForm({
          ...EMPTY,
          id_nota: n.id_nota,
          id_cliente: n.id_cliente || "",
          id_veiculo: n.id_veiculo || "",
          cliente_nome: n.cliente_nome || n.cliente_nome_snapshot || "",
          veiculo_marca: n.veiculo_marca || n.veiculo_marca_snapshot || "",
          veiculo_modelo: n.veiculo_modelo || n.veiculo_modelo_snapshot || "",
          veiculo_placa: n.veiculo_placa || n.veiculo_placa_snapshot || "",
          veiculo_cor: n.veiculo_cor || n.veiculo_cor_snapshot || "",
          veiculo_ano_fabricacao:
            n.veiculo_ano_fabricacao || n.veiculo_ano_fabricacao_snapshot || "",
          veiculo_ano_modelo:
            n.veiculo_ano_modelo || n.veiculo_ano_modelo_snapshot || "",
          veiculo_quilometragem:
            n.veiculo_quilometragem ?? n.veiculo_quilometragem_snapshot ?? "",
          data_servico: String(n.data_servico || todayISO()).slice(0, 10),
          descricao_servico: n.descricao_servico || "",
          pecas_utilizadas: n.pecas_utilizadas || "",
          valor_pecas: String(n.valor_pecas ?? 0),
          valor_mao_obra: String(n.valor_mao_obra ?? 0),
          observacoes: n.observacoes || "",
          responsavel: n.responsavel || "",
          status: n.status || "Emitida",
          status_pagamento: n.status_pagamento || "A pagar",
        });
      } catch (e) {
        flash(e.message || "Falha ao carregar nota.", "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [noteId, flash]);

  useEffect(() => {
    apiInvoke("gemini.status")
      .then((s) => s && setGeminiStatus(s))
      .catch(() => {});
  }, []);

  // Mantém status e pagamento sincronizados com o banco sempre que a tela ganha foco
  // (por exemplo, após alterar o pagamento pela lista de notas).
  useFocusEffect(
    useCallback(() => {
      if (!form.id_nota) return undefined;
      let active = true;
      apiInvoke("nota.get", { id_nota: Number(form.id_nota) })
        .then((n) => {
          if (!active || !n) return;
          setForm((prev) => ({
            ...prev,
            status: n.status || prev.status,
            status_pagamento: n.status_pagamento || "A pagar",
          }));
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [form.id_nota]),
  );

  const selectedClient = useMemo(
    () => clients.find((c) => String(c.id) === String(form.id_cliente)),
    [clients, form.id_cliente],
  );
  const vehicles = selectedClient?.veiculos || [];

  const filteredClients = useMemo(() => {
    const q = clientQuery.trim().toLowerCase();
    const list = clients || [];
    if (!q) return list.slice(0, 20);
    return list
      .filter((c) => {
        const hay =
          `${c.nome || ""} ${c.whatsapp || ""} ${(c.veiculos || []).map((v) => `${v.placa || ""} ${v.marca || ""} ${v.modelo || ""}`).join(" ")}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 20);
  }, [clients, clientQuery]);

  const total = toNum(form.valor_pecas) + toNum(form.valor_mao_obra);
  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function applyClient(client) {
    setForm((f) => ({
      ...f,
      id_cliente: client.id,
      id_veiculo: "",
      cliente_nome: client.nome || f.cliente_nome,
      veiculo_marca: "",
      veiculo_modelo: "",
      veiculo_placa: "",
      veiculo_cor: "",
      veiculo_ano_fabricacao: "",
      veiculo_ano_modelo: "",
      veiculo_quilometragem: "",
    }));
  }

  function clearClientLink() {
    setForm((f) => ({ ...f, id_cliente: "", id_veiculo: "" }));
  }

  function applyVehicle(v) {
    setForm((f) => ({
      ...f,
      id_veiculo: v.id,
      veiculo_marca: v.marca || "",
      veiculo_modelo: v.modelo || "",
      veiculo_placa: v.placa || "",
      veiculo_cor: v.cor || "",
      veiculo_ano_fabricacao: v.ano_fabricacao || f.veiculo_ano_fabricacao,
      veiculo_ano_modelo: v.ano_modelo || f.veiculo_ano_modelo,
      veiculo_quilometragem: v.quilometragem || f.veiculo_quilometragem,
    }));
  }

  async function save() {
    if (saveInProgress.current) return;
    if (!form.cliente_nome.trim()) {
      flash("Informe o nome do cliente.", "error");
      return;
    }
    if (!form.descricao_servico.trim()) {
      flash("Informe a descrição do serviço.", "error");
      return;
    }
    saveInProgress.current = true;
    setSaving(true);
    try {
      const payload = {
        ...form,
        id_nota: form.id_nota || undefined,
        id_cliente: form.id_cliente ? Number(form.id_cliente) : null,
        id_veiculo: form.id_veiculo ? Number(form.id_veiculo) : null,
        valor_pecas: toNum(form.valor_pecas),
        valor_mao_obra: toNum(form.valor_mao_obra),
      };
      const saved = await apiInvoke("nota.save", payload);
      if (saved?.id_nota) {
        await apiInvoke("nota.status", {
          id_nota: saved.id_nota,
          status: form.status || "Emitida",
        });
        if (!["Cancelada", "Arquivada"].includes(form.status)) {
          await apiInvoke("nota.paymentStatus", {
            id_nota: saved.id_nota,
            status_pagamento: form.status_pagamento || "A pagar",
          });
        }
        const refreshed = await apiInvoke("nota.get", { id_nota: saved.id_nota });
        if (refreshed) {
          setForm((prev) => ({
            ...prev,
            status: refreshed.status || prev.status,
            status_pagamento: refreshed.status_pagamento || prev.status_pagamento,
          }));
        }
      }
      flash("Nota salva.");
      navigation.goBack();
    } catch (e) {
      flash(e.message || "Não foi possível salvar.", "error");
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  async function changePaymentStatus(status) {
    if (paymentBusy || form.status_pagamento === status) return;
    if (!form.id_nota) {
      set("status_pagamento", status);
      return;
    }
    if (form.status === "Arquivada" || form.status === "Cancelada") {
      flash("Não é possível alterar o pagamento de uma nota arquivada ou cancelada.", "error");
      return;
    }
    const previous = form.status_pagamento;
    set("status_pagamento", status);
    setPaymentBusy(true);
    try {
      const saved = await apiInvoke("nota.paymentStatus", {
        id_nota: form.id_nota,
        status_pagamento: status,
      });
      if (saved) {
        setForm((prev) => ({
          ...prev,
          status: saved.status || prev.status,
          status_pagamento: saved.status_pagamento || status,
        }));
      }
      await refresh({ silent: true, suppressFlash: true });
      flash("Status de pagamento atualizado.");
    } catch (e) {
      set("status_pagamento", previous);
      flash(e.message || "Não foi possível atualizar o pagamento.", "error");
    } finally {
      setPaymentBusy(false);
    }
  }

  async function changeNoteStatus(status) {
    if (form.status === status) return;
    if (!form.id_nota) {
      set("status", status);
      return;
    }
    if (saving) return;
    setSaving(true);
    try {
      const saved = await apiInvoke("nota.status", {
        id_nota: form.id_nota,
        status,
      });
      if (saved) {
        setForm((prev) => ({
          ...prev,
          status: saved.status || status,
        }));
      } else {
        set("status", status);
      }
      await refresh({ silent: true, suppressFlash: true });
      flash("Status da nota atualizado.");
    } catch (e) {
      flash(e.message || "Não foi possível atualizar o status.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function restoreNote() {
    if (!form.id_nota) return;
    setSaving(true);
    try {
      await apiInvoke("nota.status", {
        id_nota: form.id_nota,
        status: "Emitida",
      });
      set("status", "Emitida");
      flash("Nota restaurada.");
      await refresh({ silent: true, suppressFlash: true });
    } catch (e) {
      flash(e.message || "Não foi possível restaurar.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteNote() {
    if (!form.id_nota) return;
    setDeleting(true);
    try {
      await apiInvoke("nota.delete", { id_nota: form.id_nota });
      setDeleteOpen(false);
      flash("Nota excluída.");
      await refresh({ silent: true, suppressFlash: true });
      navigation.goBack();
    } catch (e) {
      flash(e.message || "Não foi possível excluir.", "error");
    } finally {
      setDeleting(false);
    }
  }

  function applyAiResult(result) {
    const s = result?.extracted || result?.suggestion;
    if (!s) return;
    const mapped = {};
    for (const [k, v] of Object.entries(s)) {
      if (v === null || v === undefined || v === "") continue;
      mapped[k] = String(v);
    }
    if (s.veiculo_ano_fabricacao != null) {
      mapped.veiculo_ano_fabricacao = String(s.veiculo_ano_fabricacao);
    } else if (s.veiculo_ano != null) {
      mapped.veiculo_ano_fabricacao = String(s.veiculo_ano);
    }
    if (s.veiculo_ano_modelo != null) {
      mapped.veiculo_ano_modelo = String(s.veiculo_ano_modelo);
    }
    const matching = result?.matching;
    const suggestedClientId = matching?.suggestedClientId;
    const suggestedVehicleId = matching?.suggestedVehicleId;
    const suggestedClient = matching?.clientCandidates?.find(
      (client) => String(client.id) === String(suggestedClientId),
    );
    const suggestedVehicle =
      matching?.vehicleCandidates?.find(
        (vehicle) => String(vehicle.id) === String(suggestedVehicleId),
      ) ||
      suggestedClient?.veiculos?.find(
        (vehicle) => String(vehicle.id) === String(suggestedVehicleId),
      );

    setForm((prev) => ({
      ...prev,
      ...mapped,
      id_cliente: suggestedClientId || prev.id_cliente,
      id_veiculo: suggestedVehicleId || prev.id_veiculo,
      cliente_nome: suggestedClient?.nome || prev.cliente_nome || s.cliente_nome || "",
      veiculo_marca: s.veiculo_marca || suggestedVehicle?.marca || prev.veiculo_marca,
      veiculo_modelo: s.veiculo_modelo || suggestedVehicle?.modelo || prev.veiculo_modelo,
      veiculo_placa: s.veiculo_placa || suggestedVehicle?.placa || prev.veiculo_placa,
      veiculo_cor: s.veiculo_cor || suggestedVehicle?.cor || prev.veiculo_cor,
      veiculo_ano_fabricacao:
        s.veiculo_ano_fabricacao
          ? String(s.veiculo_ano_fabricacao)
          : suggestedVehicle?.ano_fabricacao
            ? String(suggestedVehicle.ano_fabricacao)
            : prev.veiculo_ano_fabricacao,
      veiculo_ano_modelo:
        s.veiculo_ano_modelo
          ? String(s.veiculo_ano_modelo)
          : suggestedVehicle?.ano_modelo
            ? String(suggestedVehicle.ano_modelo)
            : prev.veiculo_ano_modelo,
      veiculo_quilometragem:
        s.veiculo_quilometragem != null
          ? String(s.veiculo_quilometragem)
          : suggestedVehicle?.quilometragem != null
            ? String(suggestedVehicle.quilometragem)
            : prev.veiculo_quilometragem,
    }));
    flash("Dados preenchidos. Revise antes de salvar.");
  }

  async function runAiFromText() {
    if (!aiText.trim()) {
      setAiError("Digite ou cole o texto do atendimento.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      const result = await apiInvoke("gemini.parseText", { texto: aiText });
      setAiResult(result);
      applyAiResult(result);
    } catch (e) {
      setAiError(e.message || "Falha ao processar texto.");
    } finally {
      setAiLoading(false);
    }
  }

async function startRecording() {
  try {
    setAiError("");

    const permission = await requestRecordingPermissionsAsync();

    if (!permission.granted) {
      setAiError("Permissão de microfone negada.");
      return;
    }

    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
    });

    await audioRecorder.prepareToRecordAsync();
    audioRecorder.record();

    setRecording(true);
    setRecordingUri("");
  } catch (e) {
    setRecording(null);
    setAiError(e.message || "Não foi possível iniciar a gravação.");
  }
}

async function stopRecording() {
  try {
    if (!recording) return;

    await audioRecorder.stop();

    const uri = audioRecorder.uri;

    setRecording(null);
    setRecordingUri(uri || "");

    setRecordingMime(
      Platform.OS === "web" ? "audio/webm" : "audio/m4a"
    );

    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    });
  } catch (e) {
    setAiError(e.message || "Falha ao parar gravação.");
    setRecording(null);
  }
}

  async function pickAudioFile() {
    try {
      const r = await DocumentPicker.getDocumentAsync({
        type: ["audio/*", "video/mp4"],
        copyToCacheDirectory: true,
      });
      if (r.canceled) return;
      const asset = r.assets?.[0];
      if (!asset?.uri) return;
      setRecordingUri(asset.uri);
      setRecordingMime(asset.mimeType || "audio/m4a");
    } catch (e) {
      setAiError(e.message || "Falha ao selecionar áudio.");
    }
  }

  async function runAiFromAudio() {
    if (!recordingUri) {
      setAiError("Grave ou selecione um áudio primeiro.");
      return;
    }
    setAiLoading(true);
    setAiError("");
    setAiResult(null);
    try {
      let base64;
      let mimeType = recordingMime;
      if (Platform.OS === "web") {
        const response = await fetch(recordingUri);
        if (!response.ok)
          throw new Error("Não foi possível ler o arquivo de áudio.");
        const audioBlob = await response.blob();
        const bytes = new Uint8Array(await audioBlob.arrayBuffer());
        if (audioBlob.type?.startsWith("audio/")) mimeType = audioBlob.type;
        let binary = "";
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
        }
        base64 = globalThis.btoa(binary);
      } else {
        base64 = await FileSystem.readAsStringAsync(recordingUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
      }
      const result = await apiInvoke("gemini.parseAudio", {
        audioBase64: base64,
        mimeType,
      });
      setAiResult(result);
      applyAiResult(result);
      const transcript = result?.extracted?.transcricao || result?.transcript;
      if (transcript) setAiText(transcript);
    } catch (e) {
      setAiError(e.message || "Falha ao processar áudio.");
    } finally {
      setAiLoading(false);
    }
  }

  if (loading) {
    return (
      <Screen scroll={false}>
        <LoadingBlock />
      </Screen>
    );
  }

  const suggestions = aiResult?.extracted || aiResult?.suggestion || null;
  const candidates = aiResult?.matching
    ? {
        clientes: aiResult.matching.clientCandidates || [],
        veiculos: aiResult.matching.vehicleCandidates || [],
      }
    : aiResult?.candidates || {};
  const transcript = aiResult?.extracted?.transcricao || aiResult?.transcript;

  const isArchived = form.status === "Arquivada";

  return (
    <Screen>
      {isArchived && form.id_nota ? (
        <HelperBox
          tone="warning"
          icon="archive-outline"
          text="Esta nota está arquivada e não pode ser editada. Restaure para editar novamente ou exclua permanentemente."
          style={styles.boxGap}
        />
      ) : null}

      <Card>
        <SectionTitle
          title={
            form.id_nota ? "Editar nota de serviço" : "Nova nota de serviço"
          }
          subtitle={
            form.id_nota
              ? `Nota #${form.id_nota}`
              : "Selecione o cliente e veículo cadastrados ou preencha com IA."
          }
        />
        {isArchived && form.id_nota ? (
          <ButtonRow>
            <PrimaryButton
              title="Restaurar nota"
              icon="arrow-undo-outline"
              variant="blueSoft"
              disabled={saving}
              onPress={restoreNote}
            />
            <PrimaryButton
              title="Excluir nota"
              icon="trash-outline"
              variant="dangerSoft"
              disabled={saving}
              onPress={() => setDeleteOpen(true)}
            />
          </ButtonRow>
        ) : (
          <PrimaryButton
            title={showAi ? "Ocultar assistente de IA" : "Preencher com IA"}
            icon="sparkles"
            variant={showAi ? "blueSoft" : "primary"}
            onPress={() => setShowAi((v) => !v)}
          />
        )}
      </Card>

      {showAi ? (
        <Card style={{ borderColor: theme.blueBorder }}>
          <SectionTitle
            title="Assistente de preenchimento"
            subtitle="Transcreve e organiza os dados. Revise antes de salvar."
          />

          {!geminiStatus.configured ? (
            <HelperBox
              tone="warning"
              icon="warning-outline"
              text="GEMINI_API_KEY não configurada no backend/.env."
              style={styles.boxGap}
            />
          ) : null}

          <View style={styles.chipRow}>
            <Chip
              label="Texto"
              selected={aiTab === "text"}
              onPress={() => setAiTab("text")}
            />
            <Chip
              label="Áudio"
              selected={aiTab === "audio"}
              onPress={() => setAiTab("audio")}
            />
          </View>

          {aiTab === "text" ? (
            <View style={styles.aiBody}>
              <Input
                label="Texto do atendimento"
                value={aiText}
                onChangeText={setAiText}
                placeholder="Ex.: Troca de óleo do Corolla ABC-1234, mão de obra 100..."
                multiline
              />
              <PrimaryButton
                title={aiLoading ? "Analisando..." : "Analisar texto"}
                icon="sparkles-outline"
                onPress={runAiFromText}
                disabled={aiLoading}
                loading={aiLoading}
              />
            </View>
          ) : (
            <View style={styles.aiBody}>
              <Text
                style={[
                  typography.sectionSubtitle,
                  styles.helpText,
                  { color: theme.muted },
                ]}
              >
                Grave o áudio do atendimento ou selecione um arquivo. O Gemini
                transcreve e extrai os dados.
              </Text>
              <ButtonRow style={styles.boxGap}>
                {recording ? (
                  <PrimaryButton
                    title="Parar gravação"
                    icon="stop-circle-outline"
                    variant="danger"
                    onPress={stopRecording}
                  />
                ) : (
                  <PrimaryButton
                    title="Gravar áudio"
                    icon="mic-outline"
                    variant="secondary"
                    onPress={startRecording}
                  />
                )}
                <PrimaryButton
                  title="Selecionar arquivo"
                  icon="document-outline"
                  variant="secondary"
                  onPress={pickAudioFile}
                />
              </ButtonRow>
              {recordingUri ? (
                <HelperBox
                  tone="success"
                  icon="checkmark-circle-outline"
                  text="Áudio pronto para análise."
                  style={styles.boxGap}
                />
              ) : null}
              <PrimaryButton
                title={
                  aiLoading ? "Transcrevendo..." : "Transcrever e preencher"
                }
                icon="sparkles-outline"
                onPress={runAiFromAudio}
                disabled={aiLoading}
                loading={aiLoading}
              />
            </View>
          )}

          {aiError ? (
            <HelperBox
              tone="error"
              icon="alert-circle-outline"
              text={aiError}
              style={styles.boxTopGap}
            />
          ) : null}

          {aiResult ? (
            <View style={styles.aiResultWrap}>
              {transcript ? (
                <View
                  style={[
                    styles.infoBox,
                    {
                      backgroundColor: theme.surface2,
                      borderColor: theme.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      styles.infoBoxLabel,
                      { color: theme.muted },
                    ]}
                  >
                    Transcrição
                  </Text>
                  <Text style={[typography.rowSubtitle, { color: theme.text }]}>
                    {transcript}
                  </Text>
                </View>
              ) : null}

              {suggestions ? (
                <View
                  style={[
                    styles.infoBox,
                    {
                      backgroundColor: theme.surface2,
                      borderColor: theme.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.label,
                      styles.suggestionTitle,
                      { color: theme.text },
                    ]}
                  >
                    Sugestão extraída (revise antes de aplicar)
                  </Text>
                  <SuggestionRow
                    theme={theme}
                    label="Cliente"
                    value={suggestions.cliente_nome}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Veículo"
                    value={[
                      suggestions.veiculo_marca,
                      suggestions.veiculo_modelo,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Placa"
                    value={suggestions.veiculo_placa}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Cor"
                    value={suggestions.veiculo_cor}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Ano fabricação"
                    value={suggestions.veiculo_ano_fabricacao ?? suggestions.veiculo_ano}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Ano modelo"
                    value={suggestions.veiculo_ano_modelo}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Quilometragem"
                    value={
                      suggestions.veiculo_quilometragem != null
                        ? `${suggestions.veiculo_quilometragem} km`
                        : null
                    }
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Data"
                    value={suggestions.data_servico}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Descrição"
                    value={suggestions.descricao_servico}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Peças"
                    value={suggestions.pecas_utilizadas}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Valor peças"
                    value={suggestions.valor_pecas}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Valor mão de obra"
                    value={suggestions.valor_mao_obra}
                  />
                  <SuggestionRow
                    theme={theme}
                    label="Responsável"
                    value={suggestions.responsavel}
                  />
                  <PrimaryButton
                    title="Aplicar ao formulário"
                    icon="checkmark-circle-outline"
                    style={styles.boxTopGap}
                    onPress={() => applyAiResult(aiResult)}
                  />
                </View>
              ) : null}

              {candidates.clientes?.length || candidates.veiculos?.length ? (
                <View style={styles.matchWrap}>
                  <Text
                    style={[
                      typography.label,
                      styles.matchTitle,
                      { color: theme.text },
                    ]}
                  >
                    Correspondências encontradas
                  </Text>
                  {candidates.clientes?.map((c) => (
                    <TouchableOpacity
                      key={`c-${c.id}`}
                      activeOpacity={0.75}
                      style={[
                        styles.matchItem,
                        { borderBottomColor: theme.line },
                      ]}
                      onPress={() => {
                        applyClient(c);
                        flash("Cliente vinculado.");
                      }}
                    >
                      <Text
                        style={[typography.rowTitle, { color: theme.text }]}
                      >
                        {c.nome}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          styles.matchSub,
                          { color: theme.muted },
                        ]}
                      >
                        {c.whatsapp || "Sem WhatsApp"} ⬢ toque para vincular
                      </Text>
                    </TouchableOpacity>
                  ))}
                  {candidates.veiculos?.map((v) => (
                    <TouchableOpacity
                      key={`v-${v.id}`}
                      activeOpacity={0.75}
                      style={[
                        styles.matchItem,
                        { borderBottomColor: theme.line },
                      ]}
                      onPress={() => {
                        applyVehicle(v);
                        if (!form.id_cliente && v.cliente_id) {
                          const owner = clients.find(
                            (c) => String(c.id) === String(v.cliente_id),
                          );
                          if (owner) applyClient(owner);
                          set("id_veiculo", v.id);
                        }
                        flash("Veículo vinculado.");
                      }}
                    >
                      <Text
                        style={[typography.rowTitle, { color: theme.text }]}
                      >
                        {`${v.marca || ""} ${v.modelo || ""} ${v.placa ? `(${v.placa})` : ""}`.trim()}
                      </Text>
                      <Text
                        style={[
                          typography.caption,
                          styles.matchSub,
                          { color: theme.muted },
                        ]}
                      >
                        {v.proprietario || "Veículo"} ⬢ toque para vincular
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <SectionTitle
          title="Cliente e veículo"
          subtitle="Selecione um cadastro ou preencha manualmente"
        />
        <Input
          label="Buscar cliente (nome, WhatsApp ou placa)"
          value={clientQuery}
          onChangeText={setClientQuery}
          placeholder="Digite para filtrar..."
        />

        <FieldLabel>Selecionar cliente cadastrado</FieldLabel>
        <View
          style={[
            styles.selectList,
            { borderColor: theme.line, backgroundColor: theme.surface2 },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.75}
            style={[
              styles.selectItem,
              { borderBottomColor: theme.line },
              !form.id_cliente && { backgroundColor: theme.blueSoft },
              filteredClients.length === 0 && styles.selectItemLast,
            ]}
            onPress={clearClientLink}
          >
            <View style={styles.selectItemBody}>
              <Text style={[typography.rowTitle, { color: theme.text }]}>
                Preencher manualmente (sem vínculo)
              </Text>
              <Text
                style={[
                  typography.caption,
                  styles.selectItemSub,
                  { color: theme.muted },
                ]}
              >
                Não vincular a um cliente cadastrado
              </Text>
            </View>
            {!form.id_cliente ? (
              <Ionicons name="checkmark-circle" size={18} color={theme.blue} />
            ) : null}
          </TouchableOpacity>

          {filteredClients.map((c, idx) => {
            const selected = String(form.id_cliente) === String(c.id);
            return (
              <TouchableOpacity
                key={c.id}
                activeOpacity={0.75}
                style={[
                  styles.selectItem,
                  { borderBottomColor: theme.line },
                  selected && { backgroundColor: theme.blueSoft },
                  idx === filteredClients.length - 1 && styles.selectItemLast,
                ]}
                onPress={() => applyClient(c)}
              >
                <View style={styles.selectItemBody}>
                  <Text style={[typography.rowTitle, { color: theme.text }]}>
                    {c.nome}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      styles.selectItemSub,
                      { color: theme.muted },
                    ]}
                  >
                    {c.whatsapp || "Sem WhatsApp"}
                    {c.placa ? ` ⬢ ${c.placa}` : ""}
                  </Text>
                </View>
                {selected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={theme.blue}
                  />
                ) : null}
              </TouchableOpacity>
            );
          })}
          {filteredClients.length === 0 ? (
            <Text
              style={[
                typography.rowSubtitle,
                styles.emptyList,
                { color: theme.muted },
              ]}
            >
              Nenhum cliente encontrado.
            </Text>
          ) : null}
        </View>

        <FieldLabel style={styles.fieldGap}>
          Selecionar veículo cadastrado
        </FieldLabel>
        <View
          style={[
            styles.selectList,
            { borderColor: theme.line, backgroundColor: theme.surface2 },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.75}
            style={[
              styles.selectItem,
              { borderBottomColor: theme.line },
              !form.id_veiculo && { backgroundColor: theme.blueSoft },
              !form.id_cliente &&
                vehicles.length === 0 &&
                styles.selectItemLast,
            ]}
            onPress={() => set("id_veiculo", "")}
          >
            <View style={styles.selectItemBody}>
              <Text style={[typography.rowTitle, { color: theme.text }]}>
                {form.id_cliente
                  ? "Selecionar veículo (opcional)"
                  : "Selecione um cliente primeiro"}
              </Text>
            </View>
            {!form.id_veiculo ? (
              <Ionicons name="checkmark-circle" size={18} color={theme.blue} />
            ) : null}
          </TouchableOpacity>
          {vehicles.map((v, idx) => {
            const selected = String(form.id_veiculo) === String(v.id);
            return (
              <TouchableOpacity
                key={v.id}
                activeOpacity={0.75}
                style={[
                  styles.selectItem,
                  { borderBottomColor: theme.line },
                  selected && { backgroundColor: theme.blueSoft },
                  idx === vehicles.length - 1 && styles.selectItemLast,
                ]}
                onPress={() => applyVehicle(v)}
              >
                <View style={styles.selectItemBody}>
                  <Text style={[typography.rowTitle, { color: theme.text }]}>
                    {`${v.marca || ""} ${v.modelo || ""}`.trim() || "Veículo"}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      styles.selectItemSub,
                      { color: theme.muted },
                    ]}
                  >
                    {v.placa || "Sem placa"}
                    {v.cor ? ` ⬢ ${v.cor}` : ""}
                  </Text>
                </View>
                {selected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={theme.blue}
                  />
                ) : null}
              </TouchableOpacity>
            );
          })}
          {form.id_cliente && vehicles.length === 0 ? (
            <Text
              style={[
                typography.rowSubtitle,
                styles.emptyList,
                { color: theme.muted },
              ]}
            >
              Este cliente não possui veículos cadastrados.
            </Text>
          ) : null}
        </View>

        {form.id_cliente ? (
          <HelperBox
            tone="info"
            icon="link-outline"
            text="Cliente vinculado ao cadastro. Os dados abaixo podem ser ajustados para a nota."
            style={styles.boxGap}
          />
        ) : null}

        <Input
          label="Nome do cliente *"
          value={form.cliente_nome}
          onChangeText={(v) => set("cliente_nome", v)}
        />
        <View style={styles.twoColRow}>
          <Input
            label="Marca do veículo"
            value={form.veiculo_marca}
            onChangeText={(v) => set("veiculo_marca", v)}
            style={styles.colItem}
          />
          <Input
            label="Modelo do veículo"
            value={form.veiculo_modelo}
            onChangeText={(v) => set("veiculo_modelo", v)}
            style={styles.colItem}
          />
        </View>
        <View style={styles.twoColRow}>
          <Input
            label="Placa"
            value={form.veiculo_placa}
            onChangeText={(v) => set("veiculo_placa", v)}
            autoCapitalize="characters"
            style={[styles.colItem, styles.lastInput]}
          />
          <Input
            label="Cor"
            value={form.veiculo_cor}
            onChangeText={(v) => set("veiculo_cor", v)}
            style={[styles.colItem, styles.lastInput]}
          />
        </View>
      </Card>

      <Card>
        <SectionTitle title="Serviço" />
        <DateInput
          label="Data do serviço"
          value={form.data_servico}
          onChange={(v) => set("data_servico", v)}
          placeholder="Selecionar data"
        />
        <Input
          label="Descrição do serviço *"
          value={form.descricao_servico}
          onChangeText={(v) => set("descricao_servico", v)}
          multiline
        />
        <Input
          label="Peças utilizadas"
          value={form.pecas_utilizadas}
          onChangeText={(v) => set("pecas_utilizadas", v)}
          multiline
        />
        <Input
          label="Responsável"
          value={form.responsavel}
          onChangeText={(v) => set("responsavel", v)}
        />
        <Input
          label="Observações"
          value={form.observacoes}
          onChangeText={(v) => set("observacoes", v)}
          multiline
          style={styles.lastInput}
        />
      </Card>

      <Card>
        <SectionTitle title="Valores" subtitle="Mão de obra, peças e total" />
        <View style={styles.valuesRow}>
          <View
            style={[
              styles.valueBox,
              { backgroundColor: theme.surface2, borderColor: theme.line },
            ]}
          >
            <FieldLabel>Valor mão de obra</FieldLabel>
            <Input
              value={form.valor_mao_obra}
              onChangeText={(v) => set("valor_mao_obra", v)}
              keyboardType="decimal-pad"
              placeholder="0,00"
              style={styles.lastInput}
            />
            <Text
              style={[
                typography.label,
                styles.valuePreview,
                { color: theme.blue },
              ]}
            >
              {moneyBR(toNum(form.valor_mao_obra))}
            </Text>
          </View>
          <View
            style={[
              styles.valueBox,
              { backgroundColor: theme.surface2, borderColor: theme.line },
            ]}
          >
            <FieldLabel>Valor das peças</FieldLabel>
            <Input
              value={form.valor_pecas}
              onChangeText={(v) => set("valor_pecas", v)}
              keyboardType="decimal-pad"
              placeholder="0,00"
              style={styles.lastInput}
            />
            <Text
              style={[
                typography.label,
                styles.valuePreview,
                { color: theme.blue },
              ]}
            >
              {moneyBR(toNum(form.valor_pecas))}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.totalBox,
            { backgroundColor: theme.blueSoft, borderColor: theme.blueBorder },
          ]}
        >
          <Text style={[typography.caption, { color: theme.blue }]}>TOTAL</Text>
          <Text
            style={[
              typography.statValue,
              styles.totalValue,
              { color: theme.text },
            ]}
          >
            {moneyBR(total)}
          </Text>
        </View>

        <FieldLabel>Status</FieldLabel>
        <View style={styles.chipRow}>
          {["Emitida", "Rascunho", "Cancelada", "Arquivada"].map((s) => (
            <Chip
              key={s}
              label={s}
              selected={form.status === s}
              onPress={() => changeNoteStatus(s)}
            />
          ))}
        </View>

        <FieldLabel style={styles.fieldGap}>Pagamento</FieldLabel>
        <View style={styles.chipRow}>
          {["A pagar", "Pago"].map((s) => (
            <Chip
              key={s}
              label={s}
              selected={form.status_pagamento === s}
              onPress={() => changePaymentStatus(s)}
            />
          ))}
        </View>
      </Card>

      <PrimaryButton
        title={saving ? "Salvando..." : "Salvar nota"}
        onPress={save}
        disabled={saving || isArchived}
        loading={saving}
        size="lg"
        icon="checkmark"
        style={styles.submitBtn}
      />

      {form.id_nota && !isArchived ? (
        <PrimaryButton
          title="Excluir nota"
          onPress={() => setDeleteOpen(true)}
          disabled={saving || deleting}
          variant="dangerSoft"
          size="md"
          icon="trash-outline"
          style={styles.deleteBtn}
        />
      ) : null}

      <ConfirmDialog
        visible={deleteOpen}
        title="Excluir nota"
        message={`Deseja excluir permanentemente a nota #${form.id_nota || ""}? Essa ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        icon="trash-outline"
        loading={deleting}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={deleteNote}
      />
    </Screen>
  );
}

function SuggestionRow({ theme, label, value }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <View style={[styles.suggestionRow, { borderBottomColor: theme.line }]}>
      <Text
        style={[
          typography.caption,
          styles.suggestionLabel,
          { color: theme.muted },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          typography.caption,
          styles.suggestionValue,
          { color: theme.text },
        ]}
      >
        {String(value)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  aiBody: {
    marginTop: spacing.xs,
  },
  helpText: {
    marginBottom: spacing.sm,
  },
  boxGap: {
    marginBottom: spacing.sm + 2,
  },
  boxTopGap: {
    marginTop: spacing.sm + 2,
  },
  aiResultWrap: {
    marginTop: spacing.md,
    gap: spacing.sm + 2,
  },
  infoBox: {
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.md,
  },
  infoBoxLabel: {
    marginBottom: spacing.xxs,
  },
  suggestionTitle: {
    marginBottom: spacing.xs + 2,
  },
  suggestionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
  },
  suggestionLabel: {
    flex: 1,
  },
  suggestionValue: {
    flex: 2,
    textAlign: "right",
  },
  matchWrap: {
    marginTop: spacing.xxs,
  },
  matchTitle: {
    marginBottom: spacing.xs,
  },
  matchItem: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  matchSub: {
    marginTop: 2,
  },
  selectList: {
    borderWidth: 1,
    borderRadius: radius.sm,
    overflow: "hidden",
    marginBottom: spacing.md,
  },
  selectItem: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  selectItemLast: {
    borderBottomWidth: 0,
  },
  selectItemBody: {
    flex: 1,
  },
  selectItemSub: {
    marginTop: 2,
  },
  emptyList: {
    padding: spacing.md,
  },
  fieldGap: {
    marginTop: spacing.xs,
  },
  twoColRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  colItem: {
    flex: 1,
  },
  lastInput: {
    marginBottom: 0,
  },
  valuesRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  valueBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  valuePreview: {
    marginTop: spacing.xs + 2,
  },
  totalBox: {
    borderRadius: radius.md,
    padding: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  totalValue: {
    marginTop: spacing.xxs,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
  deleteBtn: {
    marginTop: spacing.sm,
  },
});
