// ═══════════════════════════════════════════════════════════════
// Type-Safe API Client — Core Type Utilities
// ═══════════════════════════════════════════════════════════════

// ───────────────────────────────────────────────────────────────
// HTTP Methods
// ───────────────────────────────────────────────────────────────

/** All supported HTTP methods */
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

// ───────────────────────────────────────────────────────────────
// Utility Types
// ───────────────────────────────────────────────────────────────

/**
 * Prettify — flattens intersection types into a single object type.
 * Improves IntelliSense display and enables excess property checking
 * on intersected object types.
 */
export type Prettify<T> = { [K in keyof T]: T[K] } & {};

// ───────────────────────────────────────────────────────────────
// Endpoint Definition
// ───────────────────────────────────────────────────────────────

/**
 * Base shape for a single endpoint definition.
 * Each endpoint must have a `response` type and may optionally
 * define `params`, `query`, and `body`.
 */
export type EndpointDefinition = {
  params?: Record<string, string>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  response: unknown;
};

/**
 * Base constraint for an API schema object.
 * Maps route paths (strings) to HTTP method maps,
 * where each method maps to an EndpointDefinition.
 */
export type ApiSchemaBase = {
  [path: string]: {
    [method in HttpMethod]?: EndpointDefinition;
  };
};

// ───────────────────────────────────────────────────────────────
// Route Parameter Extraction (Template Literal Types + infer)
// ───────────────────────────────────────────────────────────────

/**
 * ExtractRouteParams — recursively parses a route path string
 * and extracts all `:param` segments into an object type.
 *
 * @example
 * type P = ExtractRouteParams<"/users/:id/posts/:postId">
 * // { id: string; postId: string }
 */
export type ExtractRouteParams<T extends string> =
  T extends `${string}:${infer Param}/${infer Rest}`
    ? Prettify<{ [K in Param]: string } & ExtractRouteParams<Rest>>
    : T extends `${string}:${infer Param}`
      ? { [K in Param]: string }
      : {};

/**
 * HasRouteParams — checks whether a path string contains
 * any route parameters (`:param` segments).
 */
export type HasRouteParams<T extends string> =
  T extends `${string}:${string}` ? true : false;

// ───────────────────────────────────────────────────────────────
// Schema Query Types (Indexed Access + Conditional Types)
// ───────────────────────────────────────────────────────────────

/**
 * MethodsOf — returns the union of HTTP methods available
 * for a given path in the schema.
 *
 * @example
 * type M = MethodsOf<ApiSchema, "/users">  // "GET" | "POST"
 */
export type MethodsOf<
  TSchema extends ApiSchemaBase,
  TPath extends keyof TSchema & string
> = keyof TSchema[TPath] & string;

/**
 * PathsWithMethod — returns the union of paths that support
 * a specific HTTP method.
 *
 * @example
 * type P = PathsWithMethod<ApiSchema, "POST">  // "/users"
 */
export type PathsWithMethod<
  TSchema extends ApiSchemaBase,
  TMethod extends HttpMethod
> = {
  [P in keyof TSchema & string]: TMethod extends keyof TSchema[P] ? P : never;
}[keyof TSchema & string];

/**
 * ResponseOf — extracts the response type for a given
 * path + method combination.
 *
 * @example
 * type R = ResponseOf<ApiSchema, "/users/:id", "GET">
 * // { id: number; name: string; email: string }
 */
export type ResponseOf<
  TSchema extends ApiSchemaBase,
  TPath extends keyof TSchema & string,
  TMethod extends keyof TSchema[TPath] & string
> = TSchema[TPath][TMethod] extends { response: infer R } ? R : never;

// ───────────────────────────────────────────────────────────────
// Request Config Builder (Conditional + Mapped + Indexed Access)
// ───────────────────────────────────────────────────────────────

/**
 * ParamsConfig — if the endpoint defines `params`, require them
 * in the config. Otherwise, contribute nothing ({}).
 */
type ParamsConfig<TEndpoint> =
  TEndpoint extends { params: infer P } ? { params: P } : { params?: never };

/**
 * QueryConfig — if the endpoint defines `query`, allow it
 * as an optional field. Otherwise, contribute nothing ({}).
 */
type QueryConfig<TEndpoint> =
  TEndpoint extends { query: infer Q } ? { query?: Q } : { query?: never };

/**
 * BodyConfig — if the endpoint defines `body`, require it
 * in the config. Otherwise, contribute nothing ({}).
 */
type BodyConfig<TEndpoint> =
  TEndpoint extends { body: infer B } ? { body: B } : { body?: never };

/**
 * BuildRequestConfig — assembles the full request config type
 * by intersecting required/optional parts from the endpoint.
 *
 * - `params` → required if defined
 * - `query`  → optional if defined
 * - `body`   → required if defined
 * - If nothing is defined, config is `{}`
 *
 * Uses Prettify to flatten the intersection for clean IntelliSense.
 */
export type BuildRequestConfig<TEndpoint> = Prettify<
  ParamsConfig<TEndpoint> &
  QueryConfig<TEndpoint> &
  BodyConfig<TEndpoint>
>;

/**
 * IsConfigEmpty — checks if a request config resolves to
 * an empty object (no required or optional fields).
 */
export type IsConfigEmpty<TEndpoint> =
  keyof BuildRequestConfig<TEndpoint> extends never ? true : false;

/**
 * IsConfigRequired — checks if a request config has any
 * required (non-optional) fields (params or body).
 */
export type IsConfigRequired<TEndpoint> =
  TEndpoint extends { params: unknown }
    ? true
    : TEndpoint extends { body: unknown }
      ? true
      : false;

// ───────────────────────────────────────────────────────────────
// Middleware Types
// ───────────────────────────────────────────────────────────────

/** Context passed to middleware before a request is sent */
export interface BeforeRequestContext {
  path: string;
  method: string;
  url: string;
  params?: Record<string, string>;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  headers: Record<string, string>;
}

/** Context passed to middleware after a response is received */
export interface AfterResponseContext {
  path: string;
  method: string;
  url: string;
  status: number;
  data: unknown;
  headers: Record<string, string>;
}

/** Context passed to middleware when an error occurs */
export interface OnErrorContext {
  path: string;
  method: string;
  url: string;
  error: Error;
}

/** Typed middleware hooks for the API client */
export interface Middleware {
  beforeRequest?: (ctx: BeforeRequestContext) => BeforeRequestContext | Promise<BeforeRequestContext>;
  afterResponse?: (ctx: AfterResponseContext) => AfterResponseContext | Promise<AfterResponseContext>;
  onError?: (ctx: OnErrorContext) => void | Promise<void>;
}

// ───────────────────────────────────────────────────────────────
// API Client Options
// ───────────────────────────────────────────────────────────────

/** Configuration options for creating an API client */
export interface ApiClientOptions {
  baseUrl?: string;
  headers?: Record<string, string>;
  middleware?: Middleware[];
  enableValidation?: boolean;
}
