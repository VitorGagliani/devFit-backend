# Relatório de testes de usuário

Data: 03/12/2026

Foram executados os testes existentes da criação de usuários no serviço, na rota HTTP e em PostgreSQL. Resultado consolidado: **14 aprovados e nenhum reprovado**. Os testes unitários simulam o Prisma; os testes HTTP simulam o serviço. A persistência real foi verificada separadamente no teste de integração.

## Registro dos testes

| Nº | Nível | Cenário e resultado esperado | Resultado |
|---:|---|---|---|
| 1 | Serviço | Criar usuário, passando os dados ao Prisma e retornando os campos selecionados. | Aprovado |
| 2 | Serviço | Converter erro de unicidade `P2002` em `ConflictException`. | Aprovado |
| 3 | Serviço | Propagar erros de banco não relacionados à unicidade. | Aprovado |
| 4 | HTTP | Criar usuário válido com `POST /users`, retornando 201 e a resposta do serviço. | Aprovado |
| 5 | HTTP | Rejeitar ausência de campos obrigatórios com 400, sem chamar o serviço. | Aprovado |
| 6 | HTTP | Rejeitar e-mail inválido com 400, sem chamar o serviço. | Aprovado |
| 7 | HTTP | Rejeitar nome de usuário composto apenas por espaços com 400. | Aprovado |
| 8 | HTTP | Rejeitar nome de exibição composto apenas por espaços com 400. | Aprovado |
| 9 | HTTP | Rejeitar `bio` nula com 400. | Aprovado |
| 10 | HTTP | Rejeitar `avatarUrl` nula com 400. | Aprovado |
| 11 | HTTP | Remover campo extra da requisição antes de chamar o serviço. | Aprovado |
| 12 | HTTP | Remover espaços dos nomes e normalizar o e-mail para letras minúsculas. | Aprovado |
| 13 | HTTP | Retornar 409 quando o serviço sinaliza usuário duplicado. | Aprovado |
| 14 | Integração PostgreSQL | Persistir usuário, confirmar os dados no banco e rejeitar e-mail ou nome de usuário duplicados com 409. | Aprovado |

## Limites e observações

- O teste de PostgreSQL usou um banco temporário exclusivo, criado no PostgreSQL em Docker. A migração do projeto foi aplicada com sucesso, e o banco temporário foi removido após o teste.
- Os métodos `findAll`, `findOne`, `update` e `remove` do serviço ainda retornam mensagens de exemplo. Eles não implementam consulta, atualização ou exclusão reais e não foram cobertos pelos testes acima.
- A classe `User` contém apenas declarações de propriedades; o comportamento testável de criação está no serviço, no controlador e no DTO.

## Comandos executados

```shell
npx vitest run src/users/users.service.spec.ts --reporter=verbose
npx vitest run --config vitest.config.e2e.ts test/users.e2e-spec.ts test/users.database.e2e-spec.ts --reporter=verbose
```

Os dois comandos terminaram com código de saída 0. Na primeira execução, o segundo comando ignorou o teste de banco por padrão. Em seguida, o teste de banco foi executado isoladamente com `TEST_DATABASE=1` e `DATABASE_URL` apontando para o banco temporário, após `prisma migrate deploy`:

```shell
npx vitest run --config vitest.config.e2e.ts test/users.database.e2e-spec.ts --reporter=verbose
```

Essa execução também terminou com código de saída 0.
