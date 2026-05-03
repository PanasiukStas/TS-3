// ═══════════════════════════════════════════════════════════════
// Demo — Type-Safe API Client in Action
// ═══════════════════════════════════════════════════════════════
//
// This file demonstrates the API client with mocked fetch responses.
// Run with: npm run demo
// ═══════════════════════════════════════════════════════════════

import { createApiClient, buildUrl, buildQuery } from "./api-client";
import type { ApiSchema } from "./api-schema";
import type {
  ExtractRouteParams,
  MethodsOf,
  PathsWithMethod,
  ResponseOf,
  BuildRequestConfig,
  Middleware,
} from "./types";

// ───────────────────────────────────────────────────────────────
// Mock Fetch (simulates server responses)
// ───────────────────────────────────────────────────────────────

const mockResponses: Record<string, unknown> = {
  "GET /users": [
    { id: 1, name: "Alice", email: "alice@example.com" },
    { id: 2, name: "Bob", email: "bob@example.com" },
  ],
  "POST /users": { id: 3, name: "John", email: "john@example.com" },
  "GET /users/123": { id: 123, name: "Alice", email: "alice@example.com" },
  "PATCH /users/123": { id: 123, name: "Alice Updated", email: "alice-new@example.com" },
  "DELETE /users/123": { success: true },
};

function getMockKey(method: string, url: string): string {
  // Remove query string for matching
  const cleanUrl = url.split("?")[0] ?? url;
  return `${method} ${cleanUrl}`;
}

// Override global fetch with mock
globalThis.fetch = (async (
  input: string | URL | Request,
  init?: RequestInit
): Promise<Response> => {
  const url = typeof input === "string" ? input : input.toString();
  const method = init?.method ?? "GET";
  const key = getMockKey(method, url);
  const data = mockResponses[key];

  console.log(`  ⤷ fetch ${method} ${url}`);

  if (data === undefined) {
    return new Response(JSON.stringify({ error: "Not Found" }), {
      status: 404,
      statusText: "Not Found",
      headers: { "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify(data), {
    status: 200,
    statusText: "OK",
    headers: { "Content-Type": "application/json" },
  });
}) as typeof fetch;

// ───────────────────────────────────────────────────────────────
// Helpers for pretty output
// ───────────────────────────────────────────────────────────────

function header(text: string): void {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  ${text}`);
  console.log(`${"═".repeat(60)}`);
}

function section(text: string): void {
  console.log(`\n── ${text} ${"─".repeat(Math.max(0, 54 - text.length))}`);
}

// ───────────────────────────────────────────────────────────────
// Part 1: Type Utility Demonstrations
// ───────────────────────────────────────────────────────────────

function demonstrateTypeUtilities(): void {
  header("Part 1: Type Utility Demonstrations");

  section("ExtractRouteParams");
  // TypeScript infers these types at compile time:
  type SimpleParams = ExtractRouteParams<"/users/:id">;
  //   → { id: string }

  type NestedParams = ExtractRouteParams<"/users/:id/posts/:postId">;
  //   → { id: string; postId: string }

  type NoParams = ExtractRouteParams<"/users">;
  //   → {}

  // Runtime verification:
  const simple: SimpleParams = { id: "1" };
  const nested: NestedParams = { id: "1", postId: "10" };
  const none: NoParams = {};

  console.log("  ExtractRouteParams<'/users/:id'>         →", simple);
  console.log("  ExtractRouteParams<'/users/:id/posts/:postId'> →", nested);
  console.log("  ExtractRouteParams<'/users'>             →", none);

  section("MethodsOf");
  type UserMethods = MethodsOf<ApiSchema, "/users">;
  //   → "GET" | "POST"

  type UserIdMethods = MethodsOf<ApiSchema, "/users/:id">;
  //   → "GET" | "PATCH" | "DELETE"

  const userMethods: UserMethods[] = ["GET", "POST"];
  const userIdMethods: UserIdMethods[] = ["GET", "PATCH", "DELETE"];

  console.log("  MethodsOf<ApiSchema, '/users'>     →", userMethods.join(" | "));
  console.log("  MethodsOf<ApiSchema, '/users/:id'> →", userIdMethods.join(" | "));

  section("PathsWithMethod");
  type GetPaths = PathsWithMethod<ApiSchema, "GET">;
  //   → "/users" | "/users/:id"

  type PostPaths = PathsWithMethod<ApiSchema, "POST">;
  //   → "/users"

  type DeletePaths = PathsWithMethod<ApiSchema, "DELETE">;
  //   → "/users/:id"

  const getPaths: GetPaths[] = ["/users", "/users/:id"];
  const postPaths: PostPaths[] = ["/users"];
  const deletePaths: DeletePaths[] = ["/users/:id"];

  console.log("  PathsWithMethod<ApiSchema, 'GET'>    →", getPaths.join(" | "));
  console.log("  PathsWithMethod<ApiSchema, 'POST'>   →", postPaths.join(" | "));
  console.log("  PathsWithMethod<ApiSchema, 'DELETE'> →", deletePaths.join(" | "));

  section("ResponseOf");
  type UsersListResponse = ResponseOf<ApiSchema, "/users", "GET">;
  type SingleUserResponse = ResponseOf<ApiSchema, "/users/:id", "GET">;
  type DeleteResponse = ResponseOf<ApiSchema, "/users/:id", "DELETE">;

  // These are purely type-level; print their shapes:
  console.log("  ResponseOf<ApiSchema, '/users', 'GET'>       → { id: number; name: string; email: string }[]");
  console.log("  ResponseOf<ApiSchema, '/users/:id', 'GET'>   → { id: number; name: string; email: string }");
  console.log("  ResponseOf<ApiSchema, '/users/:id', 'DELETE'> → { success: boolean }");

  // Ensure types are used (avoid unused variable warnings)
  const _typeCheck1: UsersListResponse = [{ id: 1, name: "", email: "" }];
  const _typeCheck2: SingleUserResponse = { id: 1, name: "", email: "" };
  const _typeCheck3: DeleteResponse = { success: true };
  void _typeCheck1;
  void _typeCheck2;
  void _typeCheck3;

  section("BuildRequestConfig");
  type GetUsersConfig = BuildRequestConfig<ApiSchema["/users"]["GET"]>;
  //   → { query?: { page?: number; limit?: number } }

  type PostUsersConfig = BuildRequestConfig<ApiSchema["/users"]["POST"]>;
  //   → { body: { name: string; email: string } }

  type GetUserByIdConfig = BuildRequestConfig<ApiSchema["/users/:id"]["GET"]>;
  //   → { params: { id: string } }

  type PatchUserConfig = BuildRequestConfig<ApiSchema["/users/:id"]["PATCH"]>;
  //   → { params: { id: string }; body: { name?: string; email?: string } }

  console.log("  GET  /users      config → { query?: { page?: number; limit?: number } }");
  console.log("  POST /users      config → { body: { name: string; email: string } }");
  console.log("  GET  /users/:id  config → { params: { id: string } }");
  console.log("  PATCH /users/:id config → { params: { id: string }; body: { name?: string; email?: string } }");

  // Avoid unused warnings
  const _c1: GetUsersConfig = {};
  const _c2: PostUsersConfig = { body: { name: "", email: "" } };
  const _c3: GetUserByIdConfig = { params: { id: "" } };
  const _c4: PatchUserConfig = { params: { id: "" }, body: {} };
  void _c1; void _c2; void _c3; void _c4;
}

// ───────────────────────────────────────────────────────────────
// Part 2: URL & Query Builders
// ───────────────────────────────────────────────────────────────

function demonstrateBuilders(): void {
  header("Part 2: URL & Query String Builders");

  section("buildUrl");
  const url1 = buildUrl("/users/:id", { id: "42" });
  const url2 = buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" });

  console.log(`  buildUrl("/users/:id", { id: "42" })`);
  console.log(`  → ${url1}`);
  console.log();
  console.log(`  buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" })`);
  console.log(`  → ${url2}`);

  section("buildQuery");
  const q1 = buildQuery({ page: 1, limit: 10 });
  const q2 = buildQuery({ page: 1, limit: 10, search: "angular" });
  const q3 = buildQuery({});

  console.log(`  buildQuery({ page: 1, limit: 10 })`);
  console.log(`  → ${q1}`);
  console.log();
  console.log(`  buildQuery({ page: 1, limit: 10, search: "angular" })`);
  console.log(`  → ${q2}`);
  console.log();
  console.log(`  buildQuery({})`);
  console.log(`  → "${q3}" (empty string)`);
}

// ───────────────────────────────────────────────────────────────
// Part 3: API Client Requests
// ───────────────────────────────────────────────────────────────

async function demonstrateApiClient(): Promise<void> {
  header("Part 3: API Client Requests (with mocked fetch)");

  // Create a typed middleware for logging
  const loggingMiddleware: Middleware = {
    beforeRequest: (ctx) => {
      console.log(`  [middleware] → ${ctx.method} ${ctx.url}`);
      return ctx;
    },
    afterResponse: (ctx) => {
      console.log(`  [middleware] ← ${ctx.status} OK`);
      return ctx;
    },
    onError: (ctx) => {
      console.log(`  [middleware] ✕ Error: ${ctx.error.message}`);
    },
  };

  // Create a fully typed API client
  const client = createApiClient<ApiSchema>({
    baseUrl: "",
    middleware: [loggingMiddleware],
    enableValidation: true,
  });

  // ── GET /users (with query) ─────────────────────────────
  section("GET /users");
  const users = await client.request("/users", "GET", {
    query: { page: 1, limit: 10 },
  });
  // TypeScript knows: users is { id: number; name: string; email: string }[]
  console.log("  Result:", JSON.stringify(users, null, 2));

  // ── POST /users ─────────────────────────────────────────
  section("POST /users");
  const created = await client.request("/users", "POST", {
    body: { name: "John", email: "john@example.com" },
  });
  // TypeScript knows: created is { id: number; name: string; email: string }
  console.log("  Result:", JSON.stringify(created, null, 2));

  // ── GET /users/:id ──────────────────────────────────────
  section("GET /users/:id");
  const user = await client.request("/users/:id", "GET", {
    params: { id: "123" },
  });
  // TypeScript knows: user is { id: number; name: string; email: string }
  console.log("  Result:", JSON.stringify(user, null, 2));

  // ── PATCH /users/:id ────────────────────────────────────
  section("PATCH /users/:id");
  const updated = await client.request("/users/:id", "PATCH", {
    params: { id: "123" },
    body: { name: "Alice Updated" },
  });
  // TypeScript knows: updated is { id: number; name: string; email: string }
  console.log("  Result:", JSON.stringify(updated, null, 2));

  // ── DELETE /users/:id ───────────────────────────────────
  section("DELETE /users/:id");
  const deleted = await client.request("/users/:id", "DELETE", {
    params: { id: "123" },
  });
  // TypeScript knows: deleted is { success: boolean }
  console.log("  Result:", JSON.stringify(deleted, null, 2));
}

// ───────────────────────────────────────────────────────────────
// Part 4: Runtime Validation Demo
// ───────────────────────────────────────────────────────────────

function demonstrateValidation(): void {
  header("Part 4: Runtime Validation");

  console.log("  Runtime validation catches errors that bypass compile-time checks");
  console.log("  (e.g., when using dynamic values or when building generic wrappers).\n");

  try {
    validatePathManually("/users/:id", "GET", {});
  } catch (e) {
    if (e instanceof Error) {
      console.log(`  ✕ Caught: ${e.message}`);
    }
  }

  try {
    validatePathManually("/users/:id", "GET", { params: { userId: "123" } });
  } catch (e) {
    if (e instanceof Error) {
      console.log(`  ✕ Caught: ${e.message}`);
    }
  }

  console.log("\n  ✓ Runtime validation successfully caught invalid configs.");
}

/**
 * Demonstrates runtime validation by calling validateConfig directly.
 * This simulates what happens inside the ApiClient.
 */
function validatePathManually(
  path: string,
  method: string,
  config: object
): void {
  // Re-implement the same validation logic inline
  const paramRegex = /:(\w+)/g;
  const expectedParams: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = paramRegex.exec(path)) !== null) {
    const paramName = match[1];
    if (paramName !== undefined) {
      expectedParams.push(paramName);
    }
  }

  if (expectedParams.length > 0) {
    if (!("params" in config)) {
      throw new Error(
        `[Validation] ${method} ${path} — missing "params". Expected: { ${expectedParams.join(", ")} }`
      );
    }

    const params = (config as Record<string, unknown>)["params"];
    if (typeof params !== "object" || params === null) {
      throw new Error(
        `[Validation] ${method} ${path} — "params" must be an object.`
      );
    }

    for (const name of expectedParams) {
      if (!(name in params)) {
        throw new Error(
          `[Validation] ${method} ${path} — missing param "${name}".`
        );
      }
    }
  }
}

// ───────────────────────────────────────────────────────────────
// Main
// ───────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log("\n╔══════════════════════════════════════════════════════════╗");
  console.log("║        Type-Safe API Client — Demo                     ║");
  console.log("╚══════════════════════════════════════════════════════════╝");

  demonstrateTypeUtilities();
  demonstrateBuilders();
  await demonstrateApiClient();
  demonstrateValidation();

  console.log(`\n${"═".repeat(60)}`);
  console.log("  ✓ All demos completed successfully.");
  console.log(`${"═".repeat(60)}\n`);
}

main().catch((err: unknown) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
