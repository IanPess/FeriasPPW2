import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { TeamCapacityGuard } from '../guards/team-capacity.guard';
import { AprovarFeriasCommand } from './aprovar-ferias.command';

@Injectable()
export class AprovarFeriasHandler {
  constructor(
    private readonly prisma: PrismaService,
    private readonly teamCapacityGuard: TeamCapacityGuard,
  ) {}

  async execute(command: AprovarFeriasCommand): Promise<{ id: string }> {
    return this.prisma.$transaction(async (tx) => {
      const solicitacao = await tx.solicitacaoFerias.findUnique({
        where: { id: command.solicitacaoId },
        include: { funcionario: true },
      });

      if (!solicitacao) {
        throw new NotFoundException('Solicitação não encontrada.');
      }

      if (
        solicitacao.status !== StatusFerias.SOLICITADO &&
        solicitacao.status !== StatusFerias.EM_ANALISE
      ) {
        throw new BadRequestException(
          `Esta solicitação não pode ser aprovada no estado atual (${solicitacao.status}).`,
        );
      }

      await this.teamCapacityGuard.validate(solicitacao, solicitacao.funcionario);

      await tx.funcionario.update({
        where: { id: solicitacao.funcionarioId },
        data: {
          saldoDias:
            solicitacao.funcionario.saldoDias - solicitacao.diasSolicitados,
        },
      });

      await tx.solicitacaoFerias.update({
        where: { id: command.solicitacaoId, version: solicitacao.version },
        data: {
          status: StatusFerias.APROVADO,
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
          novoEstado: StatusFerias.APROVADO,
          autorId: gestorExecutivoId,
          justificativa:
            command.justificativa || 'Solicitação de férias aprovada.',
        },
      });

      return { id: solicitacao.id };
    });
  }
}