// ═══════════════════════════════════════════════════════════════
// Type Tests — Compile-Time Safety Verification
// ═══════════════════════════════════════════════════════════════
//
// This file contains type-level tests that verify the API client
// enforces correct usage at compile time. Lines marked with
// the ts-expect-error directive MUST produce a TypeScript error — if
// they don't, the test fails (tsc will report the directive as unused).
//
// Run: npx tsc --noEmit src/type-tests.ts
// ═══════════════════════════════════════════════════════════════

import { createApiClient, buildUrl } from "./api-client";
import type { ApiSchema } from "./api-schema";
import type {
  ExtractRouteParams,
  MethodsOf,
  PathsWithMethod,
  ResponseOf,
  BuildRequestConfig,
  HasRouteParams,
  Prettify,
} from "./types";

// Create a typed client for testing
const client = createApiClient<ApiSchema>();

// ═══════════════════════════════════════════════════════════════
// 1. ExtractRouteParams Tests
// ═══════════════════════════════════════════════════════════════

// ── Should extract single param ────────────────────────────
type Test_SingleParam = ExtractRouteParams<"/users/:id">;
const _singleParam: Test_SingleParam = { id: "123" };

// ── Should extract multiple params ─────────────────────────
type Test_MultiParam = ExtractRouteParams<"/users/:id/posts/:postId">;
const _multiParam: Test_MultiParam = { id: "1", postId: "10" };

// ── Should return empty for no params ──────────────────────
type Test_NoParam = ExtractRouteParams<"/users">;
const _noParam: Test_NoParam = {};

// ── Should detect route params ─────────────────────────────
type Test_HasParams = HasRouteParams<"/users/:id">;
const _hasParams: Test_HasParams = true;

type Test_NoParams = HasRouteParams<"/users">;
const _noParams: Test_NoParams = false;

// ═══════════════════════════════════════════════════════════════
// 2. MethodsOf Tests
// ═══════════════════════════════════════════════════════════════

// ── Should return "GET" | "POST" for /users ────────────────
type Test_UserMethods = MethodsOf<ApiSchema, "/users">;
const _m1: Test_UserMethods = "GET";
const _m2: Test_UserMethods = "POST";

// @ts-expect-error — DELETE is not a valid method for /users
const _m3: Test_UserMethods = "DELETE";

// ── Should return "GET" | "PATCH" | "DELETE" for /users/:id ─
type Test_UserIdMethods = MethodsOf<ApiSchema, "/users/:id">;
const _m4: Test_UserIdMethods = "GET";
const _m5: Test_UserIdMethods = "PATCH";
const _m6: Test_UserIdMethods = "DELETE";

// @ts-expect-error — POST is not a valid method for /users/:id
const _m7: Test_UserIdMethods = "POST";

// ═══════════════════════════════════════════════════════════════
// 3. PathsWithMethod Tests
// ═══════════════════════════════════════════════════════════════

// ── GET paths should include both /users and /users/:id ────
type Test_GetPaths = PathsWithMethod<ApiSchema, "GET">;
const _gp1: Test_GetPaths = "/users";
const _gp2: Test_GetPaths = "/users/:id";

// ── POST paths should only be /users ───────────────────────
type Test_PostPaths = PathsWithMethod<ApiSchema, "POST">;
const _pp1: Test_PostPaths = "/users";

// @ts-expect-error — /users/:id does not support POST
const _pp2: Test_PostPaths = "/users/:id";

// ── DELETE paths should only be /users/:id ─────────────────
type Test_DeletePaths = PathsWithMethod<ApiSchema, "DELETE">;
const _dp1: Test_DeletePaths = "/users/:id";

// @ts-expect-error — /users does not support DELETE
const _dp2: Test_DeletePaths = "/users";

// ═══════════════════════════════════════════════════════════════
// 4. ResponseOf Tests
// ═══════════════════════════════════════════════════════════════

// ── GET /users should return user array ────────────────────
type Test_UsersResponse = ResponseOf<ApiSchema, "/users", "GET">;
const _r1: Test_UsersResponse = [{ id: 1, name: "Alice", email: "alice@example.com" }];

// ── POST /users should return single user ──────────────────
type Test_CreateResponse = ResponseOf<ApiSchema, "/users", "POST">;
const _r2: Test_CreateResponse = { id: 1, name: "Alice", email: "alice@example.com" };

// ── DELETE /users/:id should return { success: boolean } ───
type Test_DeleteResponse = ResponseOf<ApiSchema, "/users/:id", "DELETE">;
const _r3: Test_DeleteResponse = { success: true };

// @ts-expect-error — wrong response shape for GET /users
const _r4: Test_UsersResponse = { id: 1, name: "Alice", email: "alice@example.com" };

// ═══════════════════════════════════════════════════════════════
// 5. BuildRequestConfig Tests
// ═══════════════════════════════════════════════════════════════

// ── GET /users — only optional query ───────────────────────
type Test_GetUsersConfig = BuildRequestConfig<ApiSchema["/users"]["GET"]>;
const _cfg1: Test_GetUsersConfig = {};
const _cfg2: Test_GetUsersConfig = { query: { page: 1 } };
const _cfg3: Test_GetUsersConfig = { query: { page: 1, limit: 10 } };

// ── POST /users — body required ────────────────────────────
type Test_PostUsersConfig = BuildRequestConfig<ApiSchema["/users"]["POST"]>;
const _cfg4: Test_PostUsersConfig = { body: { name: "John", email: "john@example.com" } };

// @ts-expect-error — body is required for POST /users
const _cfg5: Test_PostUsersConfig = {};

// ── GET /users/:id — params required ───────────────────────
type Test_GetUserConfig = BuildRequestConfig<ApiSchema["/users/:id"]["GET"]>;
const _cfg6: Test_GetUserConfig = { params: { id: "123" } };

// @ts-expect-error — params is required for GET /users/:id
const _cfg7: Test_GetUserConfig = {};

// ── PATCH /users/:id — params and body required ────────────
type Test_PatchUserConfig = BuildRequestConfig<ApiSchema["/users/:id"]["PATCH"]>;
const _cfg8: Test_PatchUserConfig = { params: { id: "123" }, body: { name: "New" } };

// @ts-expect-error — both params and body required
const _cfg9: Test_PatchUserConfig = { body: { name: "New" } };

// @ts-expect-error — both params and body required
const _cfg10: Test_PatchUserConfig = { params: { id: "123" } };

// ═══════════════════════════════════════════════════════════════
// 6. client.request() — Path Validation
// ═══════════════════════════════════════════════════════════════

// ── Valid paths ────────────────────────────────────────────
void client.request("/users", "GET", {});
void client.request("/users/:id", "GET", { params: { id: "1" } });

// @ts-expect-error — "/unknown" is not a valid path
void client.request("/unknown", "GET", {});

// @ts-expect-error — "/user" is not a valid path (typo)
void client.request("/user", "GET", {});

// ═══════════════════════════════════════════════════════════════
// 7. client.request() — Method Depends on Path
// ═══════════════════════════════════════════════════════════════

// ── Valid method/path combos ───────────────────────────────
void client.request("/users", "GET", {});
void client.request("/users", "POST", { body: { name: "Ann", email: "ann@mail.com" } });
void client.request("/users/:id", "GET", { params: { id: "1" } });
void client.request("/users/:id", "PATCH", { params: { id: "1" }, body: { name: "Updated" } });
void client.request("/users/:id", "DELETE", { params: { id: "1" } });

// @ts-expect-error — DELETE does not exist for /users
void client.request("/users", "DELETE", {});

// @ts-expect-error — PUT does not exist for /users
void client.request("/users", "PUT", {});

// @ts-expect-error — POST does not exist for /users/:id
void client.request("/users/:id", "POST", { params: { id: "1" } });

// ═══════════════════════════════════════════════════════════════
// 8. client.request() — Config Depends on Endpoint
// ═══════════════════════════════════════════════════════════════

// ── params required when endpoint defines them ─────────────
void client.request("/users/:id", "GET", { params: { id: "123" } });

// @ts-expect-error — params missing for GET /users/:id
void client.request("/users/:id", "GET", {});

// @ts-expect-error — wrong param name (userId instead of id)
void client.request("/users/:id", "GET", { params: { userId: "123" } });

// ═══════════════════════════════════════════════════════════════
// 9. client.request() — Body Required Only Where Defined
// ═══════════════════════════════════════════════════════════════

// ── body required for POST ─────────────────────────────────
void client.request("/users", "POST", {
  body: { name: "John", email: "john@example.com" },
});

// @ts-expect-error — body missing for POST /users
void client.request("/users", "POST", {});

// @ts-expect-error — body not allowed for GET /users
void client.request("/users", "GET", { body: { name: "John" } });

// ═══════════════════════════════════════════════════════════════
// 10. client.request() — Query Allowed Only Where Defined
// ═══════════════════════════════════════════════════════════════

// ── query allowed for GET /users ───────────────────────────
void client.request("/users", "GET", { query: { page: 1 } });

// @ts-expect-error — query not allowed for GET /users/:id
void client.request("/users/:id", "GET", { params: { id: "1" }, query: { page: 1 } });

// ═══════════════════════════════════════════════════════════════
// 11. client.request() — Response Type Inference
// ═══════════════════════════════════════════════════════════════

async function testResponseTypes(): Promise<void> {
  // TypeScript infers the correct return type automatically
  const users = await client.request("/users", "GET", {
    query: { page: 1 },
  });
  // users: { id: number; name: string; email: string }[]
  const firstUser = users[0];
  if (firstUser) {
    const _name: string = firstUser.name;
    const _id: number = firstUser.id;
    const _email: string = firstUser.email;
    void _name; void _id; void _email;
  }

  const created = await client.request("/users", "POST", {
    body: { name: "John", email: "john@example.com" },
  });
  // created: { id: number; name: string; email: string }
  const _createdId: number = created.id;
  void _createdId;

  const deleted = await client.request("/users/:id", "DELETE", {
    params: { id: "1" },
  });
  // deleted: { success: boolean }
  const _success: boolean = deleted.success;
  void _success;
}
void testResponseTypes;

// ═══════════════════════════════════════════════════════════════
// 12. buildUrl — Type-Safe URL Builder
// ═══════════════════════════════════════════════════════════════

// ── Valid usage ────────────────────────────────────────────
const _url1: string = buildUrl("/users/:id", { id: "42" });
const _url2: string = buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" });

// @ts-expect-error — missing required param "id"
const _url3: string = buildUrl("/users/:id", {});

// @ts-expect-error — wrong param name
const _url4: string = buildUrl("/users/:id", { userId: "42" });

// ═══════════════════════════════════════════════════════════════
// Suppress unused variable warnings
// ═══════════════════════════════════════════════════════════════
void _singleParam; void _multiParam; void _noParam;
void _hasParams; void _noParams;
void _m1; void _m2; void _m4; void _m5; void _m6;
void _gp1; void _gp2; void _pp1; void _dp1;
void _r1; void _r2; void _r3;
void _cfg1; void _cfg2; void _cfg3; void _cfg4;
void _cfg6; void _cfg8;
void _url1; void _url2;
