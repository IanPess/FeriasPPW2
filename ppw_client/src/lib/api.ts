const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

// --- CONTRATOS DE LEITURA (READ MODELS) ---

export interface HistoricoAuditoriaReadModel {
  id: string;
  estadoAnterior: string;
  novoEstado: string;
  autorNome: string;
  justificativa: string;
  dataHoraFormatada: string;
}

export interface SolicitacaoFeriasReadModel {
  id: string;
  funcionarioId: string;
  funcionarioNome: string;
  funcionarioCargo: string;
  funcionarioSetor: string;
  saldoAtualDias: number;
  dataInicio: string;
  dataFimEstimada: string;
  diasSolicitados: number;
  abonoPecuniario: boolean;
  status: string;
  motivoRecusa: string | null;
  podeAprovar: boolean;
  podeRecusar: boolean;
  podeCancelar: boolean;
  historicos: HistoricoAuditoriaReadModel[];
}

// --- CONTRATOS DE ESCRITA (COMMANDS) ---

export interface CommandResult {
  id: string;
}

export interface SolicitarFeriasPayload {
  funcionarioId: string;
  dataInicio: string;
  diasSolicitados: number;
  abonoPecuniario?: boolean;
}

export async function getFuncionarios() {
  try {
    const res = await fetch(`${API_URL}/funcionarios`, { cache: 'no-store' });
    if (!res.ok) return [];
    return await res.json();
  } catch (error) {
    console.error('Erro na requisição getFuncionarios:', error);
    return [];
  }
}

export async function criarFuncionario(data: {
  nome: string;
  email: string;
  cargo: string;
  dataAdmissao: string;
}) {
  const res = await fetch(`${API_URL}/funcionarios`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao cadastrar funcionário');
  }
  return res.json();
}

export async function atualizarFuncionario(
  id: string,
  data: {
    nome: string;
    email: string;
    cargo: string;
    dataAdmissao: string;
  },
) {
  const res = await fetch(`${API_URL}/funcionarios/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao atualizar funcionário');
  }
  return res.json();
}

export async function desativarFuncionario(id: string) {
  const res = await fetch(`${API_URL}/funcionarios/${id}/desativar`, {
    method: 'PATCH',
  });
  if (!res.ok) throw new Error('Erro ao desativar funcionário');
  return res.json();
}

// --- QUERIES DE FÉRIAS ---

export async function getSolicitacoesFerias(): Promise<
  SolicitacaoFeriasReadModel[]
> {
  try {
    const res = await fetch(`${API_URL}/ferias`, { cache: 'no-store' });
    if (!res.ok) return [];
    return await res.json();
  } catch (error) {
    console.error('Erro na requisição getSolicitacoesFerias:', error);
    return [];
  }
}

export async function getSolicitacaoFeriasById(
  id: string,
): Promise<SolicitacaoFeriasReadModel | null> {
  try {
    const res = await fetch(`${API_URL}/ferias/${id}`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch (error) {
    console.error('Erro na requisição getSolicitacaoFeriasById:', error);
    return null;
  }
}

// --- COMMANDS DE FÉRIAS ---

export async function solicitarFerias(
  data: SolicitarFeriasPayload,
): Promise<CommandResult> {
  const res = await fetch(`${API_URL}/ferias`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao solicitar férias');
  }
  return res.json();
}

export async function aprovarFerias(
  id: string,
  body?: { justificativa?: string; autorId?: string },
): Promise<CommandResult> {
  const res = await fetch(`${API_URL}/ferias/${id}/aprovar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao aprovar férias');
  }
  return res.json();
}

export async function rejeitarFerias(
  id: string,
  body?: { motivoRecusa?: string; autorId?: string },
): Promise<CommandResult> {
  const res = await fetch(`${API_URL}/ferias/${id}/rejeitar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao recusar férias');
  }
  return res.json();
}

export async function cancelarFerias(
  id: string,
  body?: { justificativa?: string; autorId?: string },
): Promise<CommandResult> {
  const res = await fetch(`${API_URL}/ferias/${id}/cancelar`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || 'Erro ao cancelar férias');
  }
  return res.json();
}