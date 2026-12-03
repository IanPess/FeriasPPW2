import { Injectable, NotFoundException } from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { CancelarFeriasCommand } from './cancelar-ferias.command';

@Injectable()
export class CancelarFeriasHandler {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CancelarFeriasCommand): Promise<{ id: string }> {
    return this.prisma.$transaction(async (tx) => {
      const solicitacao = await tx.solicitacaoFerias.findUnique({
        where: { id: command.solicitacaoId },
        include: { funcionario: true },
      });

      if (!solicitacao) {
        throw new NotFoundException('Solicitação não encontrada.');
      }

      const estadoAnterior = solicitacao.status;

      if (estadoAnterior === StatusFerias.APROVADO) {
        await tx.funcionario.update({
          where: { id: solicitacao.funcionarioId },
          data: {
            saldoDias:
              solicitacao.funcionario.saldoDias + solicitacao.diasSolicitados,
          },
        });
      }

      await tx.solicitacaoFerias.update({
        where: { id: command.solicitacaoId, version: solicitacao.version },
        data: {
          status: StatusFerias.CANCELADO,
          version: { increment: 1 },
        },
      });

      const executorId = command.autorId || solicitacao.funcionarioId;

      await tx.historicoSolicitacao.create({
        data: {
          solicitacaoId: solicitacao.id,
          estadoAnterior,
          novoEstado: StatusFerias.CANCELADO,
          autorId: executorId,
          justificativa:
            command.justificativa || 'Solicitação de férias cancelada.',
        },
      });

      return { id: solicitacao.id };
    });
  }
}