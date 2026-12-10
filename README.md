# Sistema de Chamados

Painel de suporte técnico com React e Vite, API REST com o módulo HTTP do Node.js e persistência em SQLite.

## Como executar

Use Node.js 22.12 ou uma versão mais recente.

No terminal do backend, a partir da raiz do projeto:

```powershell
cd backend
npm.cmd ci
npm.cmd run dev
```

Em outro terminal, também a partir da raiz do projeto:

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Abra [http://localhost:5173](http://localhost:5173). A API roda na porta 3333 e cria `backend/database.sqlite` automaticamente.

## Demonstração

1. Abra um chamado com título, descrição, solicitante e prioridade.
2. Clique em **Ver detalhes** para mostrar a descrição e a data de abertura.
3. Clique em **Editar**, altere a prioridade e salve.
4. Clique em **Concluir** e confira os contadores. Clique em **Reabrir** para voltar ao estado aberto.
5. Reinicie o backend e recarregue a página para demonstrar a persistência.

## API

| Método | Rota | Resposta |
| --- | --- | --- |
| GET | `/chamados` | 200 com a lista dos mais recentes primeiro |
| GET | `/chamados/:id` | 200 com o chamado ou 404 |
| POST | `/chamados` | 201 com a confirmação e o chamado ou 400 |
| PUT | `/chamados/:id` | 200 com o chamado atualizado, 400 ou 404 |
| PATCH | `/chamados/:id/status` | 200 com o status alternado ou 404 |

O POST recebe `titulo`, `descricao`, `solicitante` e `prioridade`. Use `Baixa`, `Media` ou `Alta` na API. O PUT preserva os campos omitidos e o PATCH alterna o status sem precisar de corpo. O preflight CORS por OPTIONS retorna 204.
