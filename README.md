# devFit API

API em NestJS com PostgreSQL e Prisma.

## Executar localmente

1. Instale as dependências com `npm install`.
2. Configure `DATABASE_URL` e `JWT_SECRET` no arquivo `.env`. A chave JWT deve ter pelo menos 32 bytes e ser mantida em segredo. O `compose.yaml` oferece um PostgreSQL local na porta 5433; inicie-o com `docker compose up -d` se necessário.
3. Execute `npm run prisma:generate` e `npm run prisma:deploy` para gerar o cliente e aplicar as migrações.
4. Inicie a API com `npm run start:dev` (porta 3000 por padrão, configurável por `PORT`).

As consultas SQL executadas pelo Prisma aparecem no console da aplicação com o prefixo `prisma:query`.

## Criar usuário

`POST /users` aceita JSON com `username`, `displayName`, `email` e `password` obrigatórios; `bio` e `avatarUrl` são opcionais. A senha deve ter de 8 a 128 caracteres. Exemplo:

```json
{
  "username": "ana.dev",
  "displayName": "Ana Silva",
  "email": "ana@example.com",
  "password": "uma-senha-segura",
  "bio": "Corredora",
  "avatarUrl": "https://example.com/avatar.png"
}
```

A resposta é `201` com o usuário criado, incluindo `id`, `role`, `createdAt` e `updatedAt`; a senha e seu hash nunca são retornados. Entradas inválidas retornam `400`; username ou email duplicados retornam `409`. O email é normalizado para minúsculas. Campos desconhecidos são removidos e o cadastro público sempre cria uma conta `USER`.

## Autenticação e permissões

Envie `email` e `password` para `POST /auth/login`. A resposta contém `accessToken`, que deve ser enviado nas rotas protegidas no cabeçalho `Authorization: Bearer <accessToken>`. O token expira após 15 minutos; faça login novamente quando expirar. Credenciais inválidas retornam `401`.

O login aceita até cinco tentativas por minuto por IP e retorna `429` quando o limite é excedido. Esse limite fica na memória de cada instância; configure adequadamente o proxy e um armazenamento compartilhado ao executar várias instâncias.

- `POST /users` e `GET /users/:username` são públicos; o perfil público não inclui email ou senha.
- `GET /users` e `PATCH /users/:id/role` são restritos a `ADMIN`. Para alterar a categoria, envie `{"role":"ADMIN"}` ou `{"role":"USER"}`.
- `PATCH /users/:id` e `DELETE /users/:id` exigem autenticação: um `USER` só pode alterar ou excluir a própria conta; `ADMIN` pode agir sobre qualquer conta. A alteração de perfil não muda a senha nem a categoria.
- Uma rota protegida retorna `401` sem token válido e `403` quando a categoria ou a titularidade não permite a ação. Alterações de categoria e exclusões são verificadas também para tokens já emitidos.

O primeiro administrador deve ser promovido por um operador com acesso ao banco: cadastre a conta normalmente e altere sua coluna `role` de `USER` para `ADMIN` no Prisma Studio. Depois, um administrador pode gerenciar categorias pela API. A migração preserva contas existentes sem senha; elas não podem fazer login até que recebam uma senha por um procedimento seguro de recuperação, que ainda não está disponível na API.

Execute os testes com `npm test` e `npm run test:e2e`, e compile com `npm run build`.
Para incluir o teste de integração com PostgreSQL, configure `DATABASE_URL` para um banco de testes e defina `TEST_DATABASE=1` ao executar `npm run test:e2e`. Esse teste cria e remove seu próprio registro.
