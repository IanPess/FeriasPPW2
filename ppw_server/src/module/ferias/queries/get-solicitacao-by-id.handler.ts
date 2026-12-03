import { Injectable, NotFoundException } from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { SolicitacaoFeriasReadDto } from '../dtos/solicitacao-ferias-read.dto';
import { GetSolicitacaoByIdQuery } from './get-solicitacao-by-id.query';

@Injectable()
export class GetSolicitacaoByIdHandler {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    query: GetSolicitacaoByIdQuery,
  ): Promise<SolicitacaoFeriasReadDto> {
    const item = await this.prisma.solicitacaoFerias.findUnique({
      where: { id: query.id },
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
    });

    if (!item) {
      throw new NotFoundException('Solicitação de férias não encontrada.');
    }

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
  }
}