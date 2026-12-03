export class SolicitarFeriasCommand {
  funcionarioId: string;
  dataInicio: string; // Formato YYYY-MM-DD
  diasSolicitados: number;
  abonoPecuniario?: boolean;
}