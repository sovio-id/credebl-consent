import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentNoticeRoute, deleteConsentNoticeRoute, getAllConsentNoticesRoute, getConsentNoticeRoute, updateConsentNoticeRoute } from "./routes";
import { jwtAuth } from "@/auth/jwt";
import db, { schema } from "@consent-management-service/db";
import { requireAdminAccess } from "@/auth/roles";
import { eq } from "drizzle-orm";

export const consentNoticeRoutes: OpenAPIHono = new OpenAPIHono();
consentNoticeRoutes.use('*', jwtAuth);

// Define the route for creating a consent notice
consentNoticeRoutes.use(createConsentNoticeRoute.getRoutingPath(), requireAdminAccess)
consentNoticeRoutes.openapi(createConsentNoticeRoute, async (context) => {
    console.log("Received request to create consent notice");
    const { orgId } = context.req.valid("param");
    const body = context.req.valid("json");
    const [insertedRow] = await db.insert(schema.consentNotices).values({...body, organization_id:orgId}).returning();
    return context.json({ noticeId: String(insertedRow?.id) }, 201);
});

// Define the route for retrieving a consent notice by ID
consentNoticeRoutes.use(getConsentNoticeRoute.getRoutingPath(), requireAdminAccess);
consentNoticeRoutes.openapi(getConsentNoticeRoute, async (context) => {
    const { noticeId  } = context.req.valid("param");
    const [notice] = await db
        .select()
        .from(schema.consentNotices)
        .where(eq(schema.consentNotices.id, noticeId));
    console.log(`Fetched consent notice with ID ${noticeId}:`, notice);
    if (!notice) {
        return context.json({ error: "Consent notice not found" }, 404 as const);
    }
    return context.json(notice, 200 as const);
});

// Define the route for retrieving all consent notices for an organization
consentNoticeRoutes.use(getAllConsentNoticesRoute.getRoutingPath(), requireAdminAccess);
consentNoticeRoutes.openapi(getAllConsentNoticesRoute, async (context) => {
    console.log("Received request to fetch all consent notices for organization");
    const { orgId } = context.req.valid("param");
    console.log(`Fetching consent notices for organization ID: ${orgId}`);
    const notices = await db
        .select()
        .from(schema.consentNotices)
        .where(eq(schema.consentNotices.organization_id, orgId));
    console.log(`Fetched ${notices.length} consent notices for organization ID ${orgId}`);
    return context.json(notices, 200 as const);
});

// Define the route for updating a consent notice by ID
consentNoticeRoutes.use(updateConsentNoticeRoute.getRoutingPath(), requireAdminAccess);
consentNoticeRoutes.openapi(updateConsentNoticeRoute, async (context) => {
    const { noticeId } = context.req.valid("param");
    const body = context.req.valid("json");
    const [updatedNotice] = await db
        .update(schema.consentNotices)
        .set(body)
        .where(eq(schema.consentNotices.id, noticeId))
        .returning();
    if (!updatedNotice) {
        return context.json({ error: "Consent notice not found" }, 404 as const);
    }
    return context.json(updatedNotice, 200 as const);
});

// Define the route for deleting a consent notice by ID
consentNoticeRoutes.use(deleteConsentNoticeRoute.getRoutingPath(), requireAdminAccess);
consentNoticeRoutes.openapi(deleteConsentNoticeRoute, async (context) => {
    const { noticeId } = context.req.valid("param");
    const result = await db
        .delete(schema.consentNotices)
        .where(eq(schema.consentNotices.id, noticeId))
        .returning();
    if (result.length === 0) {
        return context.json({ error: "Consent nupdateConsentNoticeRouteotice not found" }, 404 as const);
    }
    return context.json({ message: "Consent notice deleted successfully" }, 200 as const);
});
