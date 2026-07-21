# T-FLUX Backend Architecture

## Padrões de Projeto e Arquitetura

O backend do T-FLUX é construído com **NestJS**, seguindo uma arquitetura fortemente modular e padronizada. Todas as requisições passam pelas camadas: `Controller -> Service -> Repository / ORM`.

### 1. Estrutura de Módulos
Cada domínio da aplicação possui seu próprio módulo isolado, encapsulando sua lógica de negócios.
- `src/[dominio]/[dominio].module.ts`
- `src/[dominio]/[dominio].controller.ts`
- `src/[dominio]/[dominio].service.ts`
- `src/[dominio]/dto/`

### 2. Controle de Acesso (Secure-by-Default)
- **JwtAuthGuard**: Global. Todas as rotas estão protegidas. Use `@Public()` para abrir exceções (ex: `/login`).
- **RolesGuard**: Verifica se o usuário tem o perfil (role) adequado. Use `@Roles('ADMIN')`.
- **PermissionGuard**: Faz verificação granular de recursos. Use `@RequirePermission('recurso.acao')`.

### 3. Padrão de DTOs
- Todo dado externo que entra no backend **deve** ser validado por um DTO (Data Transfer Object).
- Usa-se `class-validator` para asserções (`@IsString()`, `@IsEmail()`, `@IsNotEmpty()`).
- O `ValidationPipe` global está configurado com `whitelist: true` (remove propriedades não mapeadas no DTO) e `forbidNonWhitelisted: true` (rejeita a requisição).

### 4. Respostas e Tratamento de Erros
- Exceções do tipo `HttpException` são tratadas automaticamente pelo `GlobalExceptionFilter` (localizado em `src/common/filters/global-exception.filter.ts`), retornando um payload padrão contendo `statusCode`, `timestamp`, `path` e `error`.

### 5. Integração com Banco de Dados
- **Prisma ORM**: Responsável pela modelagem, migração e manipulação do banco.
- Instanciado globalmente através do `PrismaService` (`src/database/prisma.service.ts`).

### 6. Convenções Adicionais
- **Transações:** Sempre use `prisma.$transaction()` para inserts aninhados críticos.
- **Nomenclatura de DTOs:** `Create[Entidade]Dto` e `Update[Entidade]Dto`.
- **Soft Deletes vs Hard Deletes:** De acordo com os requisitos de negócio, tickets e chats utilizam hard delete com ON DELETE CASCADE nas dependências menores. Para auditoria, logs não podem ser apagados.
