// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentNoticeRoute, deleteConsentNoticeRoute, getAllConsentNoticesRoute, getConsentNoticeRoute, updateConsentNoticeRoute } from "./routes";
import { createConsentNoticeHandler, deleteConsentNoticeHandler, getAllConsentNoticesHandler, getConsentNoticeHandler, updateConsentNoticeHandler } from "./handler";
import { requireAdminAccess } from "@/auth/roles";

const app = new OpenAPIHono();

// Define the route for creating a consent notice
app.use(createConsentNoticeRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "POST") return requireAdminAccess(c, next);
    await next();
});
app.openapi(createConsentNoticeRoute, createConsentNoticeHandler);

// Define the route for retrieving a consent notice by ID or notice code
app.use(getConsentNoticeRoute.getRoutingPath(), async (_c, next) => {
	await next();
});
app.openapi(getConsentNoticeRoute, getConsentNoticeHandler);

// // Define the route for retrieving a consent notice by notice code
// app.use(getConsentNoticeByNoticeCodeRoute.getRoutingPath(), async (c, next) => {
// 	await next();
// });
// app.openapi(getConsentNoticeByNoticeCodeRoute, getConsentNoticeByNoticeCodeHandler);

// Define the route for retrieving all consent notices for an organization
app.use(getAllConsentNoticesRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "GET") return requireAdminAccess(c, next);
    await next();
});
app.openapi(getAllConsentNoticesRoute, getAllConsentNoticesHandler);

// Define the route for updating a consent notice by ID
app.use(updateConsentNoticeRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "PUT") return requireAdminAccess(c, next);
    await next();
});
app.openapi(updateConsentNoticeRoute, updateConsentNoticeHandler);

// Define the route for deleting a consent notice by ID
app.use(deleteConsentNoticeRoute.getRoutingPath(), async (c, next) => {
    if (c.req.method === "DELETE") return requireAdminAccess(c, next);
    await next();
});
app.openapi(deleteConsentNoticeRoute, deleteConsentNoticeHandler);


export default app;
