// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { HTTPException } from "hono/http-exception";
import { runMigrations } from "@consent-management-service/db";
import { jwtAuth } from "./auth";
import { logConfiguredIssuers } from "./auth/keycloak-config";
import consentNoticeRoutes from "./routes/consentNotice";
import consentReceiptRoutes from "./routes/consentReceipts";
import { except } from "hono/combine";

await runMigrations();
logConfiguredIssuers();

const app = new OpenAPIHono();

app.use(except(["/", "/docs", "/docs/", "/openapi.json"], logger()));
app.use(
  "/*",
  cors({
    origin: process.env.CORS_ORIGIN || "*",
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  }),
);
app.use("/api/*", jwtAuth);

app.get("/", (c) => {
  return c.text("consent management API - Visit /docs for API documentation");
});

// app.use(customLogger());
app.route("/api/consent-notice", consentNoticeRoutes);
app.route("/api/consent-receipt", consentReceiptRoutes);
app.doc("/openapi.json", {
	openapi: "3.0.0",
	info: {
		version: "1.0.0",
		title: "consent management service API",
		description: "API documentation for the consent management Service",
	},
	security: [{ bearerAuth: [] }],
});

app.openAPIRegistry.registerComponent("securitySchemes", "bearerAuth", {
	type: "http",
	scheme: "bearer",
	bearerFormat: "JWT",
	description: "JWT token from CREDEBL Platform (Keycloak)",
});
// Swagger UI
app.get("/docs", swaggerUI({ url: "/openapi.json" }));
app.get("/docs/", swaggerUI({ url: "/openapi.json" }));

app.onError((err, c) => {
  console.error(err);
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  const message =
    err.cause instanceof Error
      ? err.cause.message
      : err.message || "Internal server error";
  return c.json({ error: message }, 500);
});

export default {
	port: Number(process.env.PORT) || 3000,
	fetch: app.fetch,
};


