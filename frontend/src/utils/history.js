import { todayISO } from './format';

export const CLOSED_APPOINTMENT_STATUSES = [
  'Cancelado',
  'Concluído',
  'Não compareceu',
];

export function dateKey(value) {
  if (!value) return '';
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

export function normalizePlate(plate) {
  return String(plate || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

// Atendimentos registrados manualmente + notas de serviço não canceladas.
export function serviceRecords(client) {
  const atendimentos = (client?.atendimentos || []).map((a) => ({
    key: `at-${a.id}`,
    kind: 'Atendimento',
    origem: 'Atendimento',
    data: dateKey(a.data),
    descricao: a.descricao || 'Atendimento',
    observacoes: a.observacoes || '',
    detalhe: a.observacoes || '',
    valor_total: 0,
  }));

  const notes = (client?.notes || [])
    .filter((n) => !['Cancelada', 'Arquivada'].includes(n.status))
    .map((n) => ({
      key: `nt-${n.id_nota}`,
      kind: 'Nota de serviço',
      origem: 'Nota de serviço',
      data: dateKey(n.data_servico),
      descricao: n.descricao_servico || 'Nota de serviço',
      observacoes: n.numero_nota || '',
      detalhe: [n.numero_nota, n.status].filter(Boolean).join(' · '),
      valor_total: Number(n.valor_total) || 0,
    }));

  return [...atendimentos, ...notes]
    .filter((r) => r.data)
    .sort((a, b) => b.data.localeCompare(a.data));
}

// Próximo agendamento a partir de hoje, ignorando status encerrados.
export function nextAppointment(client) {
  return (
    (client?.agendamentos || [])
      .filter(
        (a) =>
          dateKey(a.data) >= todayISO() &&
          !CLOSED_APPOINTMENT_STATUSES.includes(a.status)
      )
      .slice()
      .sort(
        (a, b) =>
          dateKey(a.data).localeCompare(dateKey(b.data)) ||
          String(a.horario || '').localeCompare(String(b.horario || ''))
      )[0] || null
  );
}

export function vehicleNotes(vehicle, client) {
  return (client?.notes || [])
    .filter((n) => {
      if (['Cancelada', 'Arquivada'].includes(n.status)) return false;
      if (n.id_veiculo != null && String(n.id_veiculo) !== '') {
        return String(n.id_veiculo) === String(vehicle?.id);
      }
      const notePlate = normalizePlate(n.veiculo_placa);
      return Boolean(notePlate) && notePlate === normalizePlate(vehicle?.placa);
    })
    .slice()
    .sort((a, b) => dateKey(b.data_servico).localeCompare(dateKey(a.data_servico)));
}

export function vehicleAtendimentos(vehicle, client) {
  return (client?.atendimentos || [])
    .filter((a) => String(a.veiculo_id) === String(vehicle?.id))
    .slice()
    .sort((a, b) => dateKey(b.data).localeCompare(dateKey(a.data)));
}

export function vehicleHistory(vehicle, client) {
  const notes = vehicleNotes(vehicle, client).map((n) => ({
    key: `nt-${n.id_nota}`,
    kind: 'Nota de serviço',
    data: dateKey(n.data_servico),
    titulo: n.descricao_servico || 'Nota de serviço',
    detalhe: [n.numero_nota, n.status].filter(Boolean).join(' · '),
    id_nota: n.id_nota,
  }));

  const atendimentos = vehicleAtendimentos(vehicle, client).map((a) => ({
    key: `at-${a.id}`,
    kind: 'Atendimento',
    data: dateKey(a.data),
    titulo: a.descricao || 'Atendimento',
    detalhe: a.observacoes || '',
  }));

  return [...notes, ...atendimentos]
    .filter((r) => r.data)
    .sort((a, b) => b.data.localeCompare(a.data));
}

export function vehicleTarefas(vehicle, client) {
  return (client?.tarefas || [])
    .filter((t) => String(t.veiculo_id) === String(vehicle?.id))
    .slice()
    .sort((a, b) => dateKey(b.data_prevista).localeCompare(dateKey(a.data_prevista)));
}
