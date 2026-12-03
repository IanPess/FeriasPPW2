export class CancelarFeriasCommand {
  constructor(
    public readonly solicitacaoId: string,
    public readonly autorId?: string,
    public readonly justificativa?: string,
  ) {}
}