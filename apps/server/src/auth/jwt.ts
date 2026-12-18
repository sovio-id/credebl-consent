// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { createMiddleware } from "hono/factory";
import { HTTPException } from "hono/http-exception";
import * as jose from "jose";
import type { AuthUser, CredeblRole, JwtPayload } from "./types";
import { resolveConfigByIssuer, isEnvironmentAllowed } from "./keycloak-config";

const jwksCache = new Map<string, jose.JWTVerifyGetKey>();

function getJwksKeySet(issuerUrl: string): jose.JWTVerifyGetKey {
  if (jwksCache.has(issuerUrl)) {
    return jwksCache.get(issuerUrl)!;
  }

  const jwksUrl = new URL(`${issuerUrl}/protocol/openid-connect/certs`);

  const keySet = jose.createRemoteJWKSet(jwksUrl, {
    cooldownDuration: 30000,
    cacheMaxAge: 600000,
  });

  jwksCache.set(issuerUrl, keySet);
  return keySet;
}

function extractRoles(payload: JwtPayload): CredeblRole[] {
  const roles = new Set<string>();

  if (payload.realm_access?.roles) {
    for (const role of payload.realm_access.roles) {
      roles.add(role);
    }
  }

  if (payload.resource_access) {
    for (const client of Object.values(payload.resource_access)) {
      if (client.roles) {
        for (const role of client.roles) {
          roles.add(role);
        }
      }
    }
  }

  const validRoles: CredeblRole[] = [
    "owner",
    "super_admin",
    "admin",
    "issuer",
    "verifier",
    "holder",
    "member",
    "platform_admin",
  ];

  return Array.from(roles).filter((role): role is CredeblRole =>
    validRoles.includes(role as CredeblRole),
  );
}
type Route = {
  method: string;
  path: string;
};

function pathToRegex(path: string): RegExp {
  const escaped = path.replace(/\//g, "\\/").replace(/:[^/]+/g, "[^/]+"); // Replace :param with generic matcher

  return new RegExp(`^${escaped}$`, "i");
}

function isRouteMatch(method: string, path: string, routes: Route[]) {
  return routes.some((route) => {
    if (route.method !== method) return false;

    const regex = pathToRegex(route.path);
    return regex.test(path);
  });
}

export const jwtAuth = createMiddleware(async (c, next) => {
  console.log(`Incoming request: sdfsfdsa${c.req.method} ${c.req.path}`);
  // const paramRegex = "([^/]+)"; // Matches any character except /
  const publicRoutes = [
    { method: "GET", path: "/api/consent-notice/:noticeId" },
    { method: "POST", path: "/api/consent-receipt" },
    { method: "POST", path: "/api/consent-receipt/withdraw" },
  ];
  console.log(`Incoming request: ${c.req.method} ${c.req.path}`);
  const isPublicNew = isRouteMatch(c.req.method, c.req.path, publicRoutes);
  console.log(`Is public route (new method): ${isPublicNew}`);
  if (isPublicNew) {
    await next();
  } else {
    console.log(`JWT authentication required for path: ${c.req.path}`);
    console.log("Performing JWT authentication");
    const authHeader = c.req.header("Authorization");
    if (!authHeader) {
      throw new HTTPException(401, {
        message: "Authorization header is required",
      });
    }

    const parts = authHeader.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
      throw new HTTPException(401, {
        message:
          "Invalid authorization header format. Expected: Bearer <token>",
      });
    }

    const token = parts[1]!;
    try {
      const unverified = jose.decodeJwt(token) as JwtPayload;
      const tokenIssuer = unverified.iss;

      if (!tokenIssuer) {
        throw new HTTPException(401, { message: "Token is missing issuer (iss) claim" });
      }

      const keycloakConfig = resolveConfigByIssuer(tokenIssuer);
      if (!keycloakConfig) {
        console.warn(`[JWT] Unrecognized issuer: "${tokenIssuer}"`);
        throw new HTTPException(401, { message: "Unauthorized" });
      }

      if (!isEnvironmentAllowed(keycloakConfig.environment)) {
        console.warn(`[JWT] Disallowed environment: ${keycloakConfig.environment}`);
        throw new HTTPException(403, { message: "Unauthorized" });
      }

      const jwks = getJwksKeySet(keycloakConfig.issuer);

      const { payload } = await jose.jwtVerify(token, jwks, {
        issuer: keycloakConfig.issuer,
        algorithms: ["RS256"],
      });

      const jwtPayload = payload as unknown as JwtPayload;
      const user: AuthUser = {
        id: jwtPayload.sub,
        email: jwtPayload.email,
        name: jwtPayload.name || jwtPayload.preferred_username,
        roles: extractRoles(jwtPayload),
        clientRoles: jwtPayload.resource_access || {},
        ecosystemAccess: jwtPayload.ecosystem_access || {},
        sessionId: jwtPayload.sid,
        rawPayload: jwtPayload,
      };
      c.set("user", user);

      await next();
    } catch (error) {
      if (error instanceof HTTPException) {
        throw error;
      }

      if (error instanceof jose.errors.JWTExpired) {
        throw new HTTPException(401, {
          message: "Token has expired",
        });
      }

      if (error instanceof jose.errors.JWTClaimValidationFailed) {
        throw new HTTPException(401, {
          message: `Token validation failed: ${error.message}`,
        });
      }

      if (error instanceof jose.errors.JWSSignatureVerificationFailed) {
        throw new HTTPException(401, {
          message: "Invalid token signature",
        });
      }

      console.error("JWT verification error:", error);
      throw new HTTPException(401, {
        message: "Invalid or malformed token",
      });
    }
  }
});

export const optionalJwtAuth = createMiddleware(async (c, next) => {
  const authHeader = c.req.header("Authorization");

  if (!authHeader) {
    await next();
    return;
  }

  return jwtAuth(c, next);
});
