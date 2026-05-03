# Type-Safe API Client Generator

Типобезпечний API client generator на TypeScript із advanced type-level programming.

## Основні можливості

- **Строго типізовані endpoint'и** — path, method, params, query, body, response
- **Compile-time перевірки** — некоректні виклики ловляться до запуску коду
- **ExtractRouteParams** — автоматичне витягування параметрів із route string
- **URL builder** — типобезпечна заміна `:param` у маршрутах
- **Query string builder** — побудова query string із об'єкта
- **Middleware** — typed hooks: beforeRequest, afterResponse, onError
- **Runtime validation** — перевірка config перед виконанням запиту

## Структура проєкту

```
src/
  types.ts          — Core type utilities (generics, conditional, mapped, template literal)
  api-schema.ts     — API schema type definition
  api-client.ts     — ApiClient class, URL/Query builders, middleware, validation
  demo.ts           — Демонстрація всіх можливостей
  type-tests.ts     — Type tests з @ts-expect-error
```

## Запуск

```bash
npm install
npm run build
npm run demo
```

## TypeScript features використані

| Feature | Де використано |
|---|---|
| `generics` | `ApiClient<TSchema>`, `createApiClient<T>()`, `buildUrl<T>()` |
| `generic constraints` | `TSchema extends ApiSchemaBase`, `TPath extends keyof TSchema & string` |
| `keyof` | `keyof TSchema`, `keyof TSchema[TPath]` |
| `indexed access types` | `TSchema[TPath][TMethod]`, `ApiSchema["/users"]["GET"]` |
| `mapped types` | `PathsWithMethod`, `Prettify<T>`, `BuildRequestConfig` |
| `conditional types` | `ParamsConfig`, `QueryConfig`, `BodyConfig`, `ResponseOf` |
| `infer` | `ExtractRouteParams`, `ResponseOf` — `infer R`, `infer Param` |
| `template literal types` | `ExtractRouteParams<"/users/:id/posts/:postId">` |
| `utility types` | `Record`, `Partial`, `Extract`, `Promise` |

## Приклад використання

```typescript
import { createApiClient } from "./api-client";
import type { ApiSchema } from "./api-schema";

const client = createApiClient<ApiSchema>({ baseUrl: "https://api.example.com" });

// TypeScript автоматично виводить тип відповіді
const users = await client.request("/users", "GET", {
  query: { page: 1, limit: 10 }
});
// users: { id: number; name: string; email: string }[]

const user = await client.request("/users/:id", "GET", {
  params: { id: "123" }
});
// user: { id: number; name: string; email: string }

const created = await client.request("/users", "POST", {
  body: { name: "John", email: "john@example.com" }
});
// created: { id: number; name: string; email: string }
```

## Type Safety — що НЕ компілюється

```typescript
// ✕ Невідомий path
client.request("/unknown", "GET", {});

// ✕ Невалідний method для path
client.request("/users", "DELETE", {});

// ✕ Відсутній обов'язковий params
client.request("/users/:id", "GET", {});

// ✕ Відсутній обов'язковий body
client.request("/users", "POST", {});

// ✕ body не дозволений для GET
client.request("/users", "GET", { body: { name: "John" } });

// ✕ query не дозволений де не визначений
client.request("/users/:id", "GET", { params: { id: "1" }, query: { page: 1 } });

// ✕ Неправильне ім'я param
client.request("/users/:id", "GET", { params: { userId: "123" } });
```

## Type Utilities

```typescript
import type { ExtractRouteParams, MethodsOf, PathsWithMethod, ResponseOf } from "./types";

type Params = ExtractRouteParams<"/users/:id/posts/:postId">;
// { id: string; postId: string }

type Methods = MethodsOf<ApiSchema, "/users">;
// "GET" | "POST"

type PostPaths = PathsWithMethod<ApiSchema, "POST">;
// "/users"

type Response = ResponseOf<ApiSchema, "/users/:id", "GET">;
// { id: number; name: string; email: string }
```

## Умови

- ✅ `strict: true`, `noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`
- ✅ Заборонено `any` — не використовується
- ✅ Заборонено `as unknown as` — не використовується
- ✅ Усі advanced TypeScript features задіяні
- ✅ Type tests з `@ts-expect-error`
- ✅ Runtime validation
- ✅ Middleware system
- ✅ URL builder + Query string builder
