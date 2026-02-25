import { swaggerUI } from "@hono/swagger-ui";
import { OpenAPIHono } from "@hono/zod-openapi";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { consentNoticeRoutes } from "./routes/consentNotice/handler";
import { jwtAuth } from "./auth";
import { consentReceiptRoutes } from "./routes/consentReceipts/handler";

const app = new OpenAPIHono();

app.use(logger());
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

const BASE_PORT = Number(process.env.PORT) || 3000;
const MAX_PORT = BASE_PORT + 10;

let port = BASE_PORT;
while (port <= MAX_PORT) {
	try {
		const server = Bun.serve({
			port,
			fetch: app.fetch,
		});
		console.log(`Server started on http://localhost:${server.port}`);
		break;
	} catch (err: unknown) {
		if (err instanceof Error && "code" in err && err.code === "EADDRINUSE") {
			console.log(`Port ${port} is busy, trying ${port + 1}...`);
			port++;
		} else {
			throw err;
		}
	}
}

export default app;
