import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module';
import { FeriasController } from './controllers/ferias.controller';
import { CltFractionGuard } from './guards/clt-fraction.guard';
import { TeamCapacityGuard } from './guards/team-capacity.guard';
import { SolicitarFeriasHandler } from './commands/solicitar-ferias.handler';
import { AprovarFeriasHandler } from './commands/aprovar-ferias.handler';
import { RecusarFeriasHandler } from './commands/recusar-ferias.handler';
import { CancelarFeriasHandler } from './commands/cancelar-ferias.handler';
import { ListSolicitacoesSummaryHandler } from './queries/list-solicitacoes-summary.handler';
import { GetSolicitacaoByIdHandler } from './queries/get-solicitacao-by-id.handler';

@Module({
  imports: [PrismaModule],
  controllers: [FeriasController],
  providers: [
    CltFractionGuard,
    TeamCapacityGuard,
    SolicitarFeriasHandler,
    AprovarFeriasHandler,
    RecusarFeriasHandler,
    CancelarFeriasHandler,
    ListSolicitacoesSummaryHandler,
    GetSolicitacaoByIdHandler,
  ],
})
export class FeriasModule {}