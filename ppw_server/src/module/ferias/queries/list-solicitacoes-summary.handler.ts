import { Injectable } from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { SolicitacaoFeriasReadDto } from '../dtos/solicitacao-ferias-read.dto';
import { ListSolicitacoesSummaryQuery } from './list-solicitacoes-summary.query';

@Injectable()
export class ListSolicitacoesSummaryHandler {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    query: ListSolicitacoesSummaryQuery,
  ): Promise<SolicitacaoFeriasReadDto[]> {
    const registros = await this.prisma.solicitacaoFerias.findMany({
      where: {
        ...(query.status ? { status: query.status as StatusFerias } : {}),
        ...(query.setor ? { funcionario: { setor: query.setor } } : {}),
      },
      include: {
        funcionario: {
          select: {
            nome: true,
            cargo: true,
            setor: true,
            saldoDias: true,
          },
        },
        historicos: {
          include: {
            autor: { select: { nome: true } },
          },
          orderBy: { timestamp: 'desc' },
        },
      },
      orderBy: { dataInicio: 'desc' },
    });

    return registros.map((item) => {
      const dataFim = new Date(item.dataInicio);
      dataFim.setDate(dataFim.getDate() + item.diasSolicitados);

      return {
        id: item.id,
        funcionarioId: item.funcionarioId,
        funcionarioNome: item.funcionario.nome,
        funcionarioCargo: item.funcionario.cargo,
        funcionarioSetor: item.funcionario.setor,
        saldoAtualDias: item.funcionario.saldoDias,
        dataInicio: item.dataInicio.toISOString(),
        dataFimEstimada: dataFim.toISOString(),
        diasSolicitados: item.diasSolicitados,
        abonoPecuniario: item.abonoPecuniario,
        status: item.status,
        motivoRecusa: item.motivoRecusa ?? null,
        podeAprovar:
          item.status === StatusFerias.SOLICITADO ||
          item.status === StatusFerias.EM_ANALISE,
        podeRecusar:
          item.status === StatusFerias.SOLICITADO ||
          item.status === StatusFerias.EM_ANALISE,
        podeCancelar:
          item.status === StatusFerias.SOLICITADO ||
          item.status === StatusFerias.EM_ANALISE ||
          item.status === StatusFerias.APROVADO,
        historicos: item.historicos.map((h) => ({
          id: h.id,
          estadoAnterior: h.estadoAnterior,
          novoEstado: h.novoEstado,
          autorNome: h.autor?.nome || 'Sistema',
          justificativa: h.justificativa || '',
          dataHoraFormatada: h.timestamp.toISOString(),
        })),
      };
    });
  }
}