# Sistema de Gestão de Férias (Tema 17)

Plataforma corporativa de RH desenvolvida com NestJS/Prisma (Backend) e Next.js/TailwindCSS (Frontend).

## 📊 Diagrama Entidade-Relacionamento (DER)

```mermaid
erDiagram
    FUNCIONARIOS ||--o{ SOLICITACOES_FERIAS : solicita
    FUNCIONARIOS ||--o{ HISTORICO_SOLICITACOES : executa
    SOLICITACOES_FERIAS ||--o{ HISTORICO_SOLICITACOES : possui

    FUNCIONARIOS {
        string id PK
        string nome
        string email UK
        string cargo
        Role role
        string setor
        datetime data_admissao
        int saldo_dias
        StatusFuncionario status
        string gestor_id FK
    }

    SOLICITACOES_FERIAS {
        string id PK
        string funcionario_id FK
        datetime data_inicio
        int dias_solicitados
        boolean abono_pecuniario
        StatusFerias status
        string motivo_recusa
        int version
    }

    HISTORICO_SOLICITACOES {
        string id PK
        string solicitacao_id FK
        StatusFerias estado_anterior
        StatusFerias novo_estado
        string autor_id FK
        string justificativa
        datetime timestamp
    }
```

## 🔄 Diagrama de Estados (Máquina de Estados)

```mermaid
stateDiagram-v2
    [*] --> RASCUNHO
    RASCUNHO --> SOLICITADO: Enviar Solicitação
    SOLICITADO --> EM_ANALISE: Iniciar Análise
    EM_ANALISE --> APROVADO: Guardas Válidas (CLT / 20% Setor)
    EM_ANALISE --> RECUSADO: Limite Excedido ou Negado
    SOLICITADO --> APROVADO: Aprovação Direta
    SOLICITADO --> RECUSADO: Recusa Direta
    APROVADO --> CANCELADO: Cancelar (Restaura Saldo)
    RECUSADO --> [*]
    CANCELADO --> [*]
```

## 🚀 Como Executar o Ambiente Locally

### Backend (NestJS)
```bash
cd ppw_server
npm install
npx prisma generate
npm run start:dev
```
*(Nota: mantenha o `ppw_server` configurado na porta `3001` para evitar conflito com a porta `8000` utilizada pelo GlitchTip).*

### Frontend (Next.js)
```bash
cd ppw_client
npm install
npm run dev
```

### Observabilidade e Resiliência Visual (GlitchTip + Docker)
```bash
cd infra
docker compose up -d
```
Após iniciar o contêiner na porta `8000`, acesse `http://localhost:8000`, entre no projeto e copie a **DSN**. Configure a variável `NEXT_PUBLIC_SENTRY_DSN` no arquivo `ppw_client/.env.local` e acesse `http://localhost:3000/ticket/teste-erros` para validar os *Error Boundaries* (`src/app/ticket/error.tsx` e `src/app/global-error.tsx`) e o envio de telemetria para o painel de *Issues*.

## 🛡️ Evidências de Resiliência e Monitoramento
* [`docs/print1.png`](./docs/print1.png) — Interface de fallback amigável do *Error Boundary* (`error.tsx`) com opção de recuperação via `reset()`.
* [`docs/print2.png`](./docs/print2.png) — Painel *Issues* do GlitchTip registrando as exceções capturadas em tempo real.

## 🏗️ Arquitetura CQRS (Command Query Responsibility Segregation)

O módulo de férias (`ppw_server/src/module/ferias`) foi refatorado na branch `refactor/cqrs` para substituir o serviço genérico (`ferias.service.ts`, removido) pelo padrão **CQRS**, separando fisicamente e logicamente as operações de mutação (**Commands**) das operações de leitura e projeção (**Queries**).

### Organização do módulo (`ppw_server/src/module/ferias`)

* **`commands/`:** Encapsulam a intenção de negócio e executam mutações consistentes no PostgreSQL:
  * `SolicitarFeriasCommand` / `SolicitarFeriasHandler`: valida colaborador ativo, aplica `CltFractionGuard` e cria a solicitação em `SOLICITADO`.
  * `AprovarFeriasCommand` / `AprovarFeriasHandler`: executa transação ACID (`$transaction`), valida `TeamCapacityGuard` (limite de 20% de ausências no setor), desconta `saldoDias` do colaborador, incrementa `version` (*Optimistic Locking*) e registra entrada em `historico_solicitacoes`.
  * `RecusarFeriasCommand` / `RecusarFeriasHandler`: valida estados finais, atualiza `status` para `RECUSADO` e `motivoRecusa` com `version` e grava trilha de auditoria.
  * `CancelarFeriasCommand` / `CancelarFeriasHandler`: atualiza `status` para `CANCELADO` com `version`, estorna `saldoDias` ao colaborador quando o estado anterior era `APROVADO` e registra o histórico.
  * Todos os *Command Handlers* retornam estritamente `{ id }`.
* **`queries/`:** Operações livres de efeitos colaterais (*side-effect free*), sem transações de escrita, alterações de saldo ou gravação de auditoria:
  * `ListSolicitacoesSummaryQuery` / `ListSolicitacoesSummaryHandler`: consulta solicitações (com filtros opcionais de `setor` e `status`) e projeta a lista no Read Model.
  * `GetSolicitacaoByIdQuery` / `GetSolicitacaoByIdHandler`: busca uma solicitação específica por `id` e projeta o `SolicitacaoFeriasReadDto`.
* **`dtos/` (`solicitacao-ferias-read.dto.ts`):** Define o `SolicitacaoFeriasReadDto` (e `HistoricoAuditoriaReadDto`), entregando dados achatados para o `ppw_client` (`funcionarioNome`, `funcionarioCargo`, `funcionarioSetor`, `saldoAtualDias`, `dataFimEstimada`, flags `podeAprovar`, `podeRecusar`, `podeCancelar` e `historicos`).
* **`controllers/` (`ferias.controller.ts`):** Delega `POST /ferias` e `PATCH /ferias/:id/{aprovar|rejeitar|cancelar}` aos *Command Handlers*, e `GET /ferias` e `GET /ferias/:id` aos *Query Handlers*.

### Fluxo de execução (Commands vs. Queries)

```mermaid
flowchart LR
    subgraph Client ["Frontend (ppw_client - Next.js)"]
        UI[page.tsx / api.ts]
    end

    subgraph Server ["Backend (ppw_server - NestJS / FeriasModule)"]
        CTRL[FeriasController]

        subgraph WriteSide ["Write Side (Commands)"]
            CMD[Command Handlers<br/>Solicitar / Aprovar / Recusar / Cancelar]
            GRD[Guards de Domínio<br/>CltFractionGuard / TeamCapacityGuard]
        end

        subgraph ReadSide ["Read Side (Queries - Side-Effect Free)"]
            QRY[Query Handlers<br/>ListSolicitacoesSummary / GetSolicitacaoById]
            DTO[SolicitacaoFeriasReadDto]
        end
    end

    DB[(PostgreSQL + Prisma<br/>solicitacao_ferias / historico_solicitacoes)]

    UI -- "POST / PATCH" --> CTRL
    CTRL --> CMD
    CMD --> GRD
    CMD -- "Transação ACID + Optimistic Locking (version) + Audit Log" --> DB
    CMD -- "Retorna apenas { id }" --> UI

    UI -- "GET /ferias e GET /ferias/:id" --> CTRL
    CTRL --> QRY
    QRY -- "Leitura sem efeito colateral" --> DB
    QRY --> DTO
    DTO -- "Read Model achatado + flags de ação" --> UI
```