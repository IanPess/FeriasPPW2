import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { RecusarFeriasCommand } from './recusar-ferias.command';

@Injectable()
export class RecusarFeriasHandler {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: RecusarFeriasCommand): Promise<{ id: string }> {
    return this.prisma.$transaction(async (tx) => {
      const solicitacao = await tx.solicitacaoFerias.findUnique({
        where: { id: command.solicitacaoId },
        include: { funcionario: true },
      });

      if (!solicitacao) {
        throw new NotFoundException('Solicitação não encontrada.');
      }

      if (
        solicitacao.status === StatusFerias.APROVADO ||
        solicitacao.status === StatusFerias.RECUSADO ||
        solicitacao.status === StatusFerias.CANCELADO
      ) {
        throw new BadRequestException(
          `A solicitação já está no estado final ${solicitacao.status}.`,
        );
      }

      await tx.solicitacaoFerias.update({
        where: { id: command.solicitacaoId, version: solicitacao.version },
        data: {
          status: StatusFerias.RECUSADO,
          motivoRecusa:
            command.motivoRecusa || 'Solicitação recusada pela gestão.',
          version: { increment: 1 },
        },
      });

      const gestorExecutivoId =
        command.autorId ||
        solicitacao.funcionario.gestorId ||
        solicitacao.funcionarioId;

      await tx.historicoSolicitacao.create({
        data: {
          solicitacaoId: solicitacao.id,
          estadoAnterior: solicitacao.status,
          novoEstado: StatusFerias.RECUSADO,
          autorId: gestorExecutivoId,
          justificativa: command.motivoRecusa || 'Solicitação recusada.',
        },
      });

      return { id: solicitacao.id };
    });
  }
}