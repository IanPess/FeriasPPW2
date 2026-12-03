import { Controller, Post, Get, Patch, Body, Param, Query } from '@nestjs/common';
import { SolicitarFeriasCommand } from '../commands/solicitar-ferias.command';
import { SolicitarFeriasHandler } from '../commands/solicitar-ferias.handler';
import { AprovarFeriasCommand } from '../commands/aprovar-ferias.command';
import { AprovarFeriasHandler } from '../commands/aprovar-ferias.handler';
import { RecusarFeriasCommand } from '../commands/recusar-ferias.command';
import { RecusarFeriasHandler } from '../commands/recusar-ferias.handler';
import { CancelarFeriasCommand } from '../commands/cancelar-ferias.command';
import { CancelarFeriasHandler } from '../commands/cancelar-ferias.handler';
import { ListSolicitacoesSummaryQuery } from '../queries/list-solicitacoes-summary.query';
import { ListSolicitacoesSummaryHandler } from '../queries/list-solicitacoes-summary.handler';
import { GetSolicitacaoByIdQuery } from '../queries/get-solicitacao-by-id.query';
import { GetSolicitacaoByIdHandler } from '../queries/get-solicitacao-by-id.handler';

@Controller('ferias')
export class FeriasController {
  constructor(
    private readonly solicitarHandler: SolicitarFeriasHandler,
    private readonly aprovarHandler: AprovarFeriasHandler,
    private readonly recusarHandler: RecusarFeriasHandler,
    private readonly cancelarHandler: CancelarFeriasHandler,
    private readonly listSummaryHandler: ListSolicitacoesSummaryHandler,
    private readonly getByIdHandler: GetSolicitacaoByIdHandler,
  ) {}

  // --- COMMANDS (Escrita) ---

  @Post()
  solicitar(@Body() command: SolicitarFeriasCommand) {
    return this.solicitarHandler.execute(command);
  }

  @Patch(':id/aprovar')
  aprovar(
    @Param('id') id: string,
    @Body('autorId') autorId?: string,
    @Body('justificativa') justificativa?: string,
  ) {
    return this.aprovarHandler.execute(
      new AprovarFeriasCommand(id, autorId, justificativa),
    );
  }

  @Patch(':id/rejeitar')
  rejeitar(
    @Param('id') id: string,
    @Body('autorId') autorId?: string,
    @Body('motivoRecusa') motivoRecusa?: string,
  ) {
    return this.recusarHandler.execute(
      new RecusarFeriasCommand(id, autorId, motivoRecusa),
    );
  }

  @Patch(':id/cancelar')
  cancelar(
    @Param('id') id: string,
    @Body('autorId') autorId?: string,
    @Body('justificativa') justificativa?: string,
  ) {
    return this.cancelarHandler.execute(
      new CancelarFeriasCommand(id, autorId, justificativa),
    );
  }

  // --- QUERIES (Leitura / Read Models) ---

  @Get()
  listSummary(
    @Query('setor') setor?: string,
    @Query('status') status?: string,
  ) {
    return this.listSummaryHandler.execute(
      new ListSolicitacoesSummaryQuery(setor, status),
    );
  }

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.getByIdHandler.execute(new GetSolicitacaoByIdQuery(id));
  }
}