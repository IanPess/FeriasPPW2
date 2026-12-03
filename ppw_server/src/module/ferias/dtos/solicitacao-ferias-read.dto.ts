export interface HistoricoAuditoriaReadDto {
  id: string;
  estadoAnterior: string;
  novoEstado: string;
  autorNome: string;
  justificativa: string;
  dataHoraFormatada: string;
}

export interface SolicitacaoFeriasReadDto {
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
  historicos: HistoricoAuditoriaReadDto[];
}