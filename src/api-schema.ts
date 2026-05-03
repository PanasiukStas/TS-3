// ═══════════════════════════════════════════════════════════════
// API Schema Definition
// ═══════════════════════════════════════════════════════════════
//
// This file defines the API schema as a type. The schema describes
// all available endpoints, their HTTP methods, required parameters,
// query options, request bodies, and response types.
//
// The ApiClient uses this schema at the type level to enforce
// compile-time safety on every API call.
// ═══════════════════════════════════════════════════════════════

/**
 * Complete API schema for a user management API.
 *
 * Endpoints:
 *   GET    /users          — list users (with optional pagination)
 *   POST   /users          — create a new user
 *   GET    /users/:id      — get a single user by ID
 *   PATCH  /users/:id      — partially update a user
 *   DELETE /users/:id      — delete a user
 */
export type ApiSchema = {
  "/users": {
    GET: {
      query: {
        page?: number;
        limit?: number;
      };
      response: {
        id: number;
        name: string;
        email: string;
      }[];
    };

    POST: {
      body: {
        name: string;
        email: string;
      };
      response: {
        id: number;
        name: string;
        email: string;
      };
    };
  };

  "/users/:id": {
    GET: {
      params: {
        id: string;
      };
      response: {
        id: number;
        name: string;
        email: string;
      };
    };

    PATCH: {
      params: {
        id: string;
      };
      body: {
        name?: string;
        email?: string;
      };
      response: {
        id: number;
        name: string;
        email: string;
      };
    };

    DELETE: {
      params: {
        id: string;
      };
      response: {
        success: boolean;
      };
    };
  };
};
