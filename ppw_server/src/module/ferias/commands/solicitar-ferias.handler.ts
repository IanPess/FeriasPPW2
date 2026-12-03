import { Injectable, NotFoundException } from '@nestjs/common';
import { StatusFerias } from '@prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { CltFractionGuard } from '../guards/clt-fraction.guard';
import { SolicitarFeriasCommand } from './solicitar-ferias.command';

@Injectable()
export class SolicitarFeriasHandler {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cltGuard: CltFractionGuard,
  ) {}

  async execute(command: SolicitarFeriasCommand): Promise<{ id: string }> {
    const funcionario = await this.prisma.funcionario.findUnique({
      where: { id: command.funcionarioId },
    });

    if (!funcionario || funcionario.status !== 'ATIVO') {
      throw new NotFoundException('Funcionário não encontrado ou inativo.');
    }

    await this.cltGuard.validate(
      { diasSolicitados: command.diasSolicitados } as any,
      funcionario,
      {
        dataInicio: new Date(command.dataInicio),
        diasSolicitados: command.diasSolicitados,
      },
    );

    const criada = await this.prisma.solicitacaoFerias.create({
      data: {
        funcionarioId: command.funcionarioId,
        dataInicio: new Date(command.dataInicio),
        diasSolicitados: command.diasSolicitados,
        abonoPecuniario: command.abonoPecuniario ?? false,
        status: StatusFerias.SOLICITADO,
      },
      select: { id: true },
    });

    return { id: criada.id };
  }
}