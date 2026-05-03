// ═══════════════════════════════════════════════════════════════
// Type-Safe API Client Implementation
// ═══════════════════════════════════════════════════════════════

import type {
  ApiSchemaBase,
  BuildRequestConfig,
  HttpMethod,
  Middleware,
  ApiClientOptions,
  BeforeRequestContext,
  AfterResponseContext,
  OnErrorContext,
  ExtractRouteParams,
} from "./types";

// ───────────────────────────────────────────────────────────────
// URL Builder
// ───────────────────────────────────────────────────────────────

/**
 * buildUrl — replaces `:param` placeholders in a route path
 * with actual values from the params object.
 *
 * @example
 * buildUrl("/users/:id/posts/:postId", { id: "1", postId: "10" })
 * // → "/users/1/posts/10"
 */
export function buildUrl<T extends string>(
  path: T,
  params: ExtractRouteParams<T>
): string {
  let result: string = path;
  const entries = Object.entries(params) as Array<[string, string]>;

  for (const [key, value] of entries) {
    result = result.replace(`:${key}`, encodeURIComponent(value));
  }

  return result;
}

// ───────────────────────────────────────────────────────────────
// Query String Builder
// ───────────────────────────────────────────────────────────────

/**
 * buildQuery — converts a flat key-value object into a
 * URL query string.
 *
 * @example
 * buildQuery({ page: 1, limit: 10, search: "angular" })
 * // → "?page=1&limit=10&search=angular"
 */
export function buildQuery(
  query: Record<string, string | number | boolean | undefined>
): string {
  const entries = Object.entries(query).filter(
    (entry): entry is [string, string | number | boolean] =>
      entry[1] !== undefined
  );

  if (entries.length === 0) return "";

  const parts = entries.map(
    ([key, value]) =>
      `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
  );

  return `?${parts.join("&")}`;
}

// ───────────────────────────────────────────────────────────────
// Runtime Validation
// ───────────────────────────────────────────────────────────────

/**
 * Checks if an object has a given property (type guard).
 */
function hasProperty<K extends string>(
  obj: object,
  key: K
): obj is Record<K, unknown> {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

/**
 * validateConfig — performs runtime checks on the request config
 * before sending. Verifies that params keys in the path have
 * corresponding values in the config.
 */
function validateConfig(
  path: string,
  method: string,
  config: object
): void {
  // Extract expected param names from path
  const paramRegex = /:(\w+)/g;
  const expectedParams: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = paramRegex.exec(path)) !== null) {
    const paramName = match[1];
    if (paramName !== undefined) {
      expectedParams.push(paramName);
    }
  }

  // If path has params, verify they exist in config
  if (expectedParams.length > 0) {
    if (!hasProperty(config, "params")) {
      throw new Error(
        `[ApiClient] ${method} ${path} — missing "params" in config. ` +
        `Expected: { ${expectedParams.join(", ")} }`
      );
    }

    const params = config.params;
    if (typeof params !== "object" || params === null) {
      throw new Error(
        `[ApiClient] ${method} ${path} — "params" must be an object.`
      );
    }

    for (const name of expectedParams) {
      if (!hasProperty(params as object, name)) {
        throw new Error(
          `[ApiClient] ${method} ${path} — missing param "${name}" in config.params.`
        );
      }
    }
  }

  // Validate method is a known HTTP method
  const validMethods: readonly string[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];
  if (!validMethods.includes(method)) {
    throw new Error(
      `[ApiClient] Invalid HTTP method: "${method}". ` +
      `Expected one of: ${validMethods.join(", ")}`
    );
  }
}

// ───────────────────────────────────────────────────────────────
// API Client Class
// ───────────────────────────────────────────────────────────────

/**
 * ApiClient — a generic, type-safe HTTP client.
 *
 * The `TSchema` type parameter carries the full API schema,
 * enabling compile-time enforcement of:
 *   - Valid paths
 *   - Allowed methods per path
 *   - Required params / query / body per endpoint
 *   - Inferred response types
 *
 * @example
 * const client = new ApiClient<ApiSchema>({ baseUrl: "https://api.example.com" });
 * const users = await client.request("/users", "GET", { query: { page: 1 } });
 */
export class ApiClient<TSchema extends ApiSchemaBase> {
  private readonly baseUrl: string;
  private readonly defaultHeaders: Record<string, string>;
  private readonly middlewares: Middleware[];
  private readonly validationEnabled: boolean;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? "";
    this.defaultHeaders = options.headers ?? {};
    this.middlewares = options.middleware ?? [];
    this.validationEnabled = options.enableValidation ?? true;
  }

  /**
   * use — registers a middleware that hooks into the request lifecycle.
   * Returns `this` for chaining.
   */
  use(middleware: Middleware): this {
    this.middlewares.push(middleware);
    return this;
  }

  /**
   * request — sends a typed HTTP request.
   *
   * @param path    — the route path (must match a key in TSchema)
   * @param method  — the HTTP method (must be defined for the path)
   * @param config  — params, query, and/or body (type depends on endpoint)
   * @returns         a Promise resolving to the endpoint's response type
   */
  async request<
    TPath extends keyof TSchema & string,
    TMethod extends keyof TSchema[TPath] & string
  >(
    path: TPath,
    method: TMethod,
    config: BuildRequestConfig<TSchema[TPath][TMethod]>
  ): Promise<
    TSchema[TPath][TMethod] extends { response: infer R } ? R : never
  > {
    // ── Runtime validation ──────────────────────────────────
    if (this.validationEnabled) {
      validateConfig(path, method, config as object);
    }

    // ── Build URL ───────────────────────────────────────────
    let url: string = path;
    if (hasProperty(config as object, "params")) {
      const params = (config as object as Record<string, Record<string, string>>)["params"];
      if (params) {
        const paramEntries = Object.entries(params);
        for (const [key, value] of paramEntries) {
          url = url.replace(`:${key}`, encodeURIComponent(value));
        }
      }
    }

    // ── Build query string ──────────────────────────────────
    if (hasProperty(config as object, "query")) {
      const query = (config as object as Record<string, Record<string, string | number | boolean | undefined>>)["query"];
      if (query) {
        url += buildQuery(query);
      }
    }

    const fullUrl = `${this.baseUrl}${url}`;

    // ── Extract body ────────────────────────────────────────
    let bodyData: unknown = undefined;
    if (hasProperty(config as object, "body")) {
      bodyData = (config as object as Record<string, unknown>)["body"];
    }

    // ── Prepare request context ─────────────────────────────
    let requestCtx: BeforeRequestContext = {
      path,
      method,
      url: fullUrl,
      params: hasProperty(config as object, "params")
        ? (config as object as Record<string, Record<string, string>>)["params"]
        : undefined,
      query: hasProperty(config as object, "query")
        ? (config as object as Record<string, Record<string, unknown>>)["query"]
        : undefined,
      body: typeof bodyData === "object" && bodyData !== null
        ? bodyData as Record<string, unknown>
        : undefined,
      headers: { ...this.defaultHeaders },
    };

    // ── Run beforeRequest middleware ─────────────────────────
    for (const mw of this.middlewares) {
      if (mw.beforeRequest) {
        requestCtx = await mw.beforeRequest(requestCtx);
      }
    }

    // ── Execute HTTP request ────────────────────────────────
    try {
      const fetchOptions: RequestInit = {
        method,
        headers: {
          "Content-Type": "application/json",
          ...requestCtx.headers,
        },
      };

      if (bodyData !== undefined) {
        fetchOptions.body = JSON.stringify(bodyData);
      }

      const response = await fetch(requestCtx.url, fetchOptions);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status}: ${response.statusText}`
        );
      }

      const data: unknown = await response.json();

      // ── Run afterResponse middleware ───────────────────────
      let responseCtx: AfterResponseContext = {
        path,
        method,
        url: requestCtx.url,
        status: response.status,
        data,
        headers: Object.fromEntries(response.headers.entries()),
      };

      for (const mw of this.middlewares) {
        if (mw.afterResponse) {
          responseCtx = await mw.afterResponse(responseCtx);
        }
      }

      return responseCtx.data as TSchema[TPath][TMethod] extends {
        response: infer R;
      }
        ? R
        : never;
    } catch (error) {
      // ── Run onError middleware ─────────────────────────────
      const err =
        error instanceof Error ? error : new Error(String(error));

      const errorCtx: OnErrorContext = {
        path,
        method,
        url: requestCtx.url,
        error: err,
      };

      for (const mw of this.middlewares) {
        if (mw.onError) {
          await mw.onError(errorCtx);
        }
      }

      throw err;
    }
  }
}

// ───────────────────────────────────────────────────────────────
// Factory Function
// ───────────────────────────────────────────────────────────────

/**
 * createApiClient — factory function to create a typed API client.
 *
 * @example
 * const client = createApiClient<ApiSchema>({ baseUrl: "/api" });
 */
export function createApiClient<TSchema extends ApiSchemaBase>(
  options?: ApiClientOptions
): ApiClient<TSchema> {
  return new ApiClient<TSchema>(options);
}
