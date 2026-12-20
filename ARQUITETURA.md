# Arquitetura — LF Barber

Guia da estrutura do projeto. **Todo código novo segue este documento**, e todo código antigo é migrado para ele aos poucos (ver [Plano de migração](#9-plano-de-migração)).

> Decisão de arquitetura: o sistema continua **full-stack em Next.js** (App Router), sem back-end separado. O código é organizado em **módulos por funcionalidade** (`features/`), com **camadas separadas** no servidor, no mesmo espírito do NestJS. As camadas de regra de negócio e de acesso a dados **não dependem do Next.js**, o que deixa aberta a possibilidade de extrair um back-end no futuro sem reescrever a lógica.

---

## Sumário

1. [Stack](#1-stack)
2. [Regras de ouro](#2-regras-de-ouro)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Anatomia de uma feature](#4-anatomia-de-uma-feature)
5. [Camadas do servidor](#5-camadas-do-servidor)
6. [Exemplo completo: `professionals`](#6-exemplo-completo-professionals)
7. [Convenções](#7-convenções)
8. [Mapa de features](#8-mapa-de-features)
9. [Plano de migração](#9-plano-de-migração)
10. [Fluxo de trabalho no Git](#10-fluxo-de-trabalho-no-git)

---

## 1. Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 |
| Linguagem | TypeScript (strict) |
| Estilo | Tailwind CSS 4 |
| Banco | PostgreSQL (Neon) |
| ORM | Prisma |
| Autenticação | Auth.js v5 (credenciais + Google) |
| Validação | Zod |
| Pagamentos | Mercado Pago |
| E-mail | Resend |
| Hospedagem | Vercel |
| Testes | Vitest (unitário/integração) + Playwright (e2e) |

---

## 2. Regras de ouro

1. **`app/` só tem rotas.** `page.tsx` e `layout.tsx` são finos: buscam os dados pela feature e renderizam o componente dela. **Proibido usar `db` dentro de `app/`.**
2. **Cada funcionalidade é uma pasta em `features/`** e contém tudo o que é só dela.
3. **O servidor tem quatro camadas** com responsabilidades fixas: `actions` → `service` → `repository`, com `schemas` para validar a entrada (ver seção 5).
4. **`service` e `repository` não importam nada do Next.js** (`next/cache`, `next/navigation`, `next/headers`...). São TypeScript puro.
5. **Só o `repository` usa o Prisma.**
6. **Usado em mais de um lugar → `shared/`.** Usado só numa feature → fica dentro dela.
7. **Uma feature não importa arquivos internos de outra.** Ela usa apenas o que a outra exporta no seu `index.ts`.
8. **Toda query filtra pela barbearia** (`barbershopId`). Sem exceção: o sistema é multi-tenant.

---

## 3. Estrutura de pastas

```
src/
├── app/                          ← rotas (as URLs não mudam)
│   ├── (auth)/                   login, cadastro, recuperar senha
│   ├── (onboarding)/
│   ├── (dashboard)/dashboard/    painel da barbearia
│   ├── (legal)/                  termos, privacidade
│   ├── [slug]/                   página pública e agendamento
│   ├── conta/                    área do cliente
│   ├── superadmin/
│   └── api/                      route handlers (auth, webhooks, health)
│
├── features/                     ← uma pasta por funcionalidade
│   ├── professionals/
│   ├── appointments/
│   └── ...
│
├── shared/                       ← o que é usado por mais de uma feature
│   ├── components/
│   │   ├── ui/                   button, input, modal, table, toast...
│   │   └── layout/               container, section...
│   ├── hooks/
│   ├── lib/
│   │   ├── db.ts                 instância do Prisma
│   │   ├── auth/                 helpers de sessão e redirecionamento
│   │   ├── permissions.ts        requireMembership, requireRole...
│   │   ├── errors.ts             AppError e helpers de erro
│   │   ├── action-result.ts      tipo ActionResult e toActionResult()
│   │   ├── formatters/           moeda, datas, telefone
│   │   ├── validators/           cpf, cep, telefone
│   │   ├── masks.ts
│   │   ├── logger.ts
│   │   ├── email/
│   │   └── analytics.ts          posthog
│   └── types/
│
├── styles/
├── auth.ts                       configuração do Auth.js
├── middleware.ts
└── instrumentation.ts
```

### Imports

O atalho `@/*` (já configurado no `tsconfig.json`) aponta para `src/`, então as pastas novas já funcionam sem configuração extra:

```ts
import { Button } from "@/shared/components/ui/button";
import { ProfessionalsList } from "@/features/professionals";
```

Use sempre o atalho `@/`, nunca caminhos relativos longos como `../../../shared`. Dentro da mesma feature, caminhos relativos curtos (`./`, `../`) são permitidos.

---

## 4. Anatomia de uma feature

```
features/professionals/
├── components/                   componentes React desta feature
│   ├── professionals-list.tsx
│   ├── professional-form.tsx
│   └── professional-card.tsx
├── hooks/                        hooks de UI (estado de formulário, filtros...)
│   └── use-professional-form.ts
├── mappers/                      converte dados do banco no formato da tela
│   └── professional.mapper.ts
├── lib/                          funções puras usadas só aqui
├── types/                        tipos usados pelos componentes
│   └── professional.types.ts
├── server/
│   ├── professionals.actions.ts
│   ├── professionals.service.ts
│   ├── professionals.repository.ts
│   ├── professionals.schemas.ts
│   └── professionals.queries.ts  (opcional: leituras usadas pelas páginas)
└── index.ts                      API pública da feature
```

Nem toda feature precisa de todas as pastas. **Crie a pasta quando houver o primeiro arquivo para ela.**

### `index.ts`: o que a feature expõe

```ts
// features/professionals/index.ts
export { ProfessionalsList } from "./components/professionals-list";
export type { ProfessionalView } from "./types/professional.types";
```

As páginas em `app/` e as outras features importam **só** por aqui: `import { ProfessionalsList } from "@/features/professionals"`.

> Exceção: as Server Actions e queries são importadas direto de `server/`, porque não devem ir parar no bundle do cliente por engano: `import { createProfessional } from "@/features/professionals/server/professionals.actions"`.

---

## 5. Camadas do servidor

```
Componente (form)
   │  chama
   ▼
actions.ts     ← "controller": porta de entrada
   │  valida com schemas.ts, confere permissão
   ▼
service.ts     ← regra de negócio
   │
   ▼
repository.ts  ← único acesso ao banco (Prisma)
```

| Arquivo | Pode | Não pode |
|---|---|---|
| `*.actions.ts` | `"use server"`, `requireRole`, validar com Zod, chamar service, `revalidatePath`, `redirect`, registrar analytics | Usar `db` direto; conter regra de negócio |
| `*.service.ts` | Regras de negócio, chamar um ou mais repositories, lançar `AppError` | Importar `next/*`; usar `db` direto; conhecer `FormData` ou sessão |
| `*.repository.ts` | Prisma (`db.*`), montar `where`/`select`/`include` | Regra de negócio; importar `next/*` |
| `*.schemas.ts` | Schemas Zod e os tipos inferidos (`z.infer`) | Qualquer outra coisa |
| `*.queries.ts` | Leituras para Server Components: confere permissão e chama o service | Escrever dados |

### Contexto: quem está chamando

O service recebe o contexto como parâmetro, e não lê a sessão sozinho:

```ts
// shared/types/context.ts
export type TenantContext = {
  barbershopId: string;
  userId: string;
  role: MemberRole;
  professionalId: string | null;
};
```

### Erros

O service **lança** um `AppError` com mensagem para o usuário. A action **converte** o erro em `ActionResult`.

```ts
// shared/lib/errors.ts
export class AppError extends Error {
  constructor(message: string, public readonly code = "APP_ERROR") {
    super(message);
    this.name = "AppError";
  }
}
```

```ts
// shared/lib/action-result.ts
import { ZodError } from "zod";
import { AppError } from "./errors";
import { log } from "./logger";

export type ActionResult<T = void> =
  | { success: true; message?: string; data?: T }
  | { success: false; error: string };

export function toActionError(err: unknown): { success: false; error: string } {
  if (err instanceof AppError) return { success: false, error: err.message };
  if (err instanceof ZodError) {
    return { success: false, error: err.issues[0]?.message ?? "Dados inválidos." };
  }
  log.error("erro inesperado em action", {}, err);
  return { success: false, error: "Algo deu errado. Tente novamente." };
}
```

> Erros de permissão (`requireRole`) continuam usando `redirect`, porque acontecem na action, fora do service.

---

## 6. Exemplo completo: `professionals`

### `server/professionals.schemas.ts`

```ts
import { z } from "zod";

const currentYear = new Date().getFullYear();

export const createProfessionalSchema = z.object({
  name: z.string().trim().min(1, "Nome do profissional é obrigatório.")
    .max(100, "Nome deve ter no máximo 100 caracteres."),
  bio: z.string().trim().max(500, "Bio deve ter no máximo 500 caracteres.")
    .optional().transform((v) => v || null),
  yearStarted: z.number().int()
    .min(1950).max(currentYear, `Ano de início deve estar entre 1950 e ${currentYear}.`)
    .optional(),
  specialties: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
});

export type CreateProfessionalInput = z.infer<typeof createProfessionalSchema>;
```

### `server/professionals.repository.ts`

```ts
import { db } from "@/shared/lib/db";
import type { Prisma } from "@prisma/client";

export const professionalsRepository = {
  findById(barbershopId: string, id: string) {
    return db.professional.findFirst({ where: { id, barbershopId } });
  },

  countFutureAppointments(professionalId: string) {
    return db.appointment.count({
      where: { professionalId, date: { gte: new Date() }, status: { in: ["pending", "confirmed"] } },
    });
  },

  create(data: Prisma.ProfessionalUncheckedCreateInput) {
    return db.professional.create({ data });
  },

  update(id: string, data: Prisma.ProfessionalUpdateInput) {
    return db.professional.update({ where: { id }, data });
  },
};
```

### `server/professionals.service.ts`

```ts
import { AppError } from "@/shared/lib/errors";
import type { TenantContext } from "@/shared/types/context";
import { professionalsRepository as repo } from "./professionals.repository";
import type { CreateProfessionalInput } from "./professionals.schemas";

export const professionalsService = {
  async create(ctx: TenantContext, input: CreateProfessionalInput) {
    return repo.create({
      ...input,
      yearStarted: input.yearStarted ?? null,
      barbershopId: ctx.barbershopId,
      isActive: true,
    });
  },

  async deactivate(ctx: TenantContext, id: string, opts: { confirmed: boolean }) {
    const professional = await repo.findById(ctx.barbershopId, id);
    if (!professional) throw new AppError("Profissional não encontrado.", "NOT_FOUND");

    const future = await repo.countFutureAppointments(id);
    if (future > 0 && !opts.confirmed) {
      return { requiresConfirm: true as const, futureAppointments: future };
    }

    await repo.update(id, { isActive: false });
    return { requiresConfirm: false as const };
  },
};
```

### `server/professionals.actions.ts`

```ts
"use server";

import { revalidatePath } from "next/cache";
import { type ActionResult, toActionError } from "@/shared/lib/action-result";
import { requireModuleAccess } from "@/shared/lib/modules";
import { requireRole, toTenantContext } from "@/shared/lib/permissions";
import { createProfessionalSchema } from "./professionals.schemas";
import { professionalsService } from "./professionals.service";

export async function createProfessional(raw: unknown): Promise<ActionResult> {
  const membership = await requireRole("admin");
  await requireModuleAccess(membership.barbershopId, "profissionais");

  try {
    const input = createProfessionalSchema.parse(raw);
    await professionalsService.create(toTenantContext(membership), input);
  } catch (err) {
    return toActionError(err);
  }

  revalidatePath("/dashboard/profissionais");
  revalidatePath("/dashboard/settings/acessos");
  return { success: true, message: "Profissional adicionado com sucesso." };
}
```

### `app/(dashboard)/dashboard/profissionais/page.tsx`

```tsx
import { ProfessionalsList } from "@/features/professionals";
import { getProfessionalsPageData } from "@/features/professionals/server/professionals.queries";

export default async function ProfissionaisPage() {
  const data = await getProfessionalsPageData();
  return <ProfessionalsList {...data} />;
}
```

---

## 7. Convenções

### Nomes

| O quê | Padrão | Exemplo |
|---|---|---|
| Pastas de feature | inglês, plural, kebab-case | `features/time-blocks` |
| Arquivos | kebab-case | `professional-form.tsx` |
| Arquivos de servidor | `<feature>.<camada>.ts` | `professionals.service.ts` |
| Componentes | PascalCase | `ProfessionalForm` |
| Hooks | `use-` no arquivo, `use` na função | `use-professional-form.ts` → `useProfessionalForm` |
| URLs | **português** (é o que o usuário vê) | `/dashboard/profissionais` |
| Textos na tela | português | |
| Código (variáveis, funções) | inglês | `createProfessional` |

### Componentes

- Server Component por padrão. Use `"use client"` só quando precisar de estado, efeito ou evento.
- Componente genérico (botão, modal, input) → `shared/components/ui`.
- Componente com regra de uma feature → `features/<feature>/components`.

### Dinheiro e datas

- Valores sempre em **centavos** (`Int`) no banco e no servidor. Converter para reais só na tela, com o formatador de `shared/lib/formatters`.
- Datas de agenda sempre tratadas no fuso **America/Sao_Paulo**. Helpers em `shared/lib/formatters/date.ts`.

### Testes

- Testes unitários do service ficam ao lado: `professionals.service.test.ts`.
- Testes de integração continuam em `tests/integration/<feature>/`.
- Toda feature migrada mantém os testes que já existiam, com os imports atualizados.

---

## 8. Mapa de features

| Feature | Rotas atuais | Origem do código hoje |
|---|---|---|
| `auth` | `(auth)/*`, `verify-email`, `auth/continue` | `(auth)/*/actions.ts`, `lib/password-reset`, `lib/email-verification`, `lib/auth-redirect` |
| `onboarding` | `(onboarding)/onboarding` | `onboarding/actions.ts`, `onboarding/data.ts` |
| `terms` | `aceitar-termos`, `(legal)/*` | `lib/terms*` |
| `access` (cargos, acessos e convites) | `dashboard/settings/acessos`, `convite/[token]` | `settings/acessos/actions.ts`, `convite/[token]/actions.ts` |
| `barbershops` (configurações) | `dashboard/settings` | `settings/actions.ts` |
| `dashboard-home` | `dashboard` | `dashboard/actions.ts`, `dashboard/page.tsx` |
| `professionals` | `dashboard/profissionais` | `profissionais/actions.ts`, `lib/professional-counts` |
| `services` | (dentro de settings) | `settings/actions.ts` |
| `clients` | `dashboard/clients` | `clients/actions.ts` |
| `appointments` (agenda) | `dashboard/agenda` | `agenda/agenda-actions.ts`, `lib/appointment-core`, `lib/availability`, `lib/agenda-*`, `lib/slot-config` |
| `time-blocks` | (dentro da agenda) | `agenda/agenda-actions.ts` |
| `booking` (agendamento público) | `[slug]`, `[slug]/book` | `[slug]/book/actions.ts` |
| `comandas` | `dashboard/comandas` | `comandas/actions.ts` |
| `products` (e estoque) | `dashboard/produtos` | `produtos/actions.ts`, `lib/product-suggestions` |
| `combos` | `dashboard/combos` | `combos/actions.ts` |
| `packages` | `dashboard/pacotes`, `[slug]/pacotes` | `pacotes/actions.ts` |
| `club` (assinatura dos clientes) | `dashboard/clube`, `[slug]/clube` | `clube/actions.ts`, `[slug]/clube/actions.ts`, `lib/clube-flag`, `lib/otp-clube` |
| `payments` (Mercado Pago) | `api/webhooks/*` | **novo** (substitui `lib/asaas*`) |
| `billing` (planos da plataforma) | `dashboard/assinar`, `dashboard/suspenso`, `planos` | `assinar/actions.ts`, `lib/plans`, `lib/pricing`, `lib/modules` |
| `commissions` | `dashboard/comissoes` | `comissoes/actions.ts` |
| `revenue` | `dashboard/faturamento` | `faturamento/actions.ts` |
| `reports` | `dashboard/relatorios` | `relatorios/actions.ts`, `lib/reports/*` |
| `goals` e `tv` | `tv`, settings | `tv/*`, `settings/tv-goals-section` |
| `reviews` | `avaliar/[token]` | `avaliar/[token]/actions.ts`, `lib/reviews-server` |
| `referrals` | `dashboard/indicacoes` | `lib/referral*` |
| `insights` | `dashboard/insights` | `insights/actions.ts` |
| `marketing` | `dashboard/marketing` | `marketing/actions.ts` |
| `livia` (IA) | `api/livia` | `api/livia/route.ts`, `components/livia-bubble` |
| `client-area` | `conta/*` | `components/client-area/*` |
| `superadmin` | `superadmin` | `superadmin/page.tsx` |
| `landing` | `/`, `produto` | `components/landing/*` |

### O que vai para `shared/`

| Hoje | Destino |
|---|---|
| `components/ui/*` | `shared/components/ui/*` (exceto `selo-asaas.tsx`, que sai) |
| `components/layout/*`, `public-footer.tsx`, `barbershop-map.tsx` | `shared/components/layout/*` |
| `hooks/*` | `shared/hooks/*` (ou para a feature, se usado só lá) |
| `lib/db`, `lib/logger`, `lib/env`, `lib/utils`, `lib/masks` | `shared/lib/*` |
| `lib/permissions`, `lib/modules`, `lib/terms-gate`, `lib/email-gate` | `shared/lib/*` |
| `lib/cpf`, `lib/cep`, `lib/date-only` | `shared/lib/validators/*` e `shared/lib/formatters/*` |
| `lib/email`, `lib/whatsapp` | `shared/lib/email/`, `shared/lib/whatsapp.ts` |
| `lib/posthog` | `shared/lib/analytics.ts` |
| `lib/rate-limit`, `lib/token-hash`, `lib/blob-upload`, `lib/image-compress` | `shared/lib/*` |
| `lib/fonts*` | `shared/lib/fonts/*` |
| Os vários `type ActionResult` (repetido em 3 arquivos) | `shared/lib/action-result.ts` |

---

## 9. Plano de migração

A migração é **feature por feature**. O sistema continua funcionando o tempo todo.

### Etapa 0 — Preparação
- [ ] Este documento no repositório
- [ ] `npm install zod`
- [ ] `.vscode/settings.json` forçando UTF-8
- [ ] Criar `shared/lib/errors.ts`, `shared/lib/action-result.ts` e `shared/types/context.ts`

### Etapa 1 — `shared/` (de uma vez, numa sessão só)
- [ ] Mover os arquivos da tabela "O que vai para `shared/`" (no VS Code, arraste pelo explorador e aceite "atualizar imports")
- [ ] `npx tsc --noEmit` sem erros
- [ ] `npm run dev` e navegar pelo painel

### Etapa 2 — Piloto: `professionals`
- [ ] Migrar seguindo a seção 6
- [ ] Ajustar este documento com o que se aprendeu

### Etapa 3 — Features simples
- [ ] `services` · [ ] `clients` · [ ] `products` · [ ] `combos` · [ ] `packages` · [ ] `reviews`

### Etapa 4 — Features complexas
- [ ] `appointments` + `time-blocks` · [ ] `comandas` · [ ] `club` + `payments` (já com Mercado Pago) · [ ] `commissions` · [ ] `revenue` · [ ] `reports`

### Etapa 5 — Fluxos de entrada e restante
- [ ] `auth` · [ ] `onboarding` · [ ] `access` · [ ] `booking` · [ ] `client-area` · [ ] `billing` · [ ] `dashboard-home` · [ ] `goals`/`tv` · [ ] `referrals` · [ ] `insights` · [ ] `marketing` · [ ] `livia` · [ ] `superadmin` · [ ] `landing`

### Etapa final
- [ ] Nenhum `db.` dentro de `app/`
- [ ] Pastas `src/components`, `src/hooks` e `src/lib` vazias e removidas
- [ ] Este documento revisado

### Checklist de cada feature

1. Criar a branch `refactor/<feature>`
2. Criar a pasta `features/<feature>/` com as subpastas necessárias
3. Separar a action antiga em `schemas` → `repository` → `service` → `actions`
4. Mover os componentes da rota para `features/<feature>/components`
5. Deixar o `page.tsx` fino
6. Atualizar os imports dos testes
7. Validar:
   - [ ] `npx tsc --noEmit` sem erros
   - [ ] `npm run dev` e testar criar, editar, listar e excluir com cada perfil do seed (admin, barbeiro, cliente)
   - [ ] `npm test` passando para a feature
8. Commit, merge na `main` no mesmo dia e avisar o outro dev

---

## 10. Fluxo de trabalho no Git

- **Uma branch por feature**, de vida curta: `refactor/professionals`, `feat/mercado-pago`, `fix/agenda-timezone`.
- **Avise antes de começar uma feature**, para dois devs não mexerem nos mesmos arquivos ao mesmo tempo.
- **Commits no padrão Conventional Commits:**
  - `refactor(professionals): separa actions em service e repository`
  - `feat(payments): adiciona webhook do Mercado Pago`
  - `fix(agenda): corrige fuso horário dos slots`
- **Arquivos sempre em UTF-8.** Confira no canto inferior direito do VS Code. Para fixar, adicione ao `.vscode/settings.json`:

```json
{
  "files.encoding": "utf8",
  "files.autoGuessEncoding": false
}
```
