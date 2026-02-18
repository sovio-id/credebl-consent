import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentNoticeRoute } from "./routes";
import { jwtAuth } from "@/auth/jwt";
import db, { schema } from "@consent-management-service/db";
// import { schema } from "@consent-management-service/db/schema";

export const createConsentNoticeRoutes = new OpenAPIHono();
createConsentNoticeRoutes.use('*', jwtAuth);
createConsentNoticeRoutes.openapi(createConsentNoticeRoute, async (context) => {
    console.log("Received request to create consent notice");
    const { orgId } = context.req.valid("param");
    const body = context.req.valid("json");
    const [insertedRow] = await db.insert(schema.consentNotices).values({...body, organization_id:orgId}).returning();
    return context.json({ noticeId: String(insertedRow?.id) }, 201);
});