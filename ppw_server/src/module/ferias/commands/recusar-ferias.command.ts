export class RecusarFeriasCommand {
  constructor(
    public readonly solicitacaoId: string,
    public readonly autorId?: string,
    public readonly motivoRecusa?: string,
  ) {}
}