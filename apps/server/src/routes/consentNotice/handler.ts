import db, { schema } from "@consent-management-service/db";
import { eq } from "drizzle-orm";

// Handler function for creating a consent notice
export async function createConsentNoticeHandler(context:any) {
    console.log("Received request to create consent notice");
    const { orgId } = context.req.valid("param");
    const body = context.req.valid("json");
    const [insertedRow] = await db.insert(schema.consentNotices).values({...body, organization_id:orgId}).returning();
    return context.json({ noticeId: String(insertedRow?.id) }, 201);
}

// Handler function for retrieving a consent notice by ID
export async function getConsentNoticeHandler(context:any) {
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
}

// Handler function for retrieving all consent notices for an organization
export async function getAllConsentNoticesHandler(context:any) {
    console.log("Received request to fetch all consent notices for organization");
    const { orgId } = context.req.valid("param");
    console.log(`Fetching consent notices for organization ID: ${orgId}`);
    const notices = await db
        .select()
        .from(schema.consentNotices)
        .where(eq(schema.consentNotices.organization_id, orgId));
    console.log(`Fetched ${notices.length} consent notices for organization ID ${orgId}`);
    return context.json(notices, 200 as const);
}

// Handler function for updating a consent notice by ID
export async function updateConsentNoticeHandler(context:any) {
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
}

// Handler function for deleting a consent notice by ID
export async function deleteConsentNoticeHandler(context:any) {
    const { noticeId } = context.req.valid("param");
    const result = await db
        .delete(schema.consentNotices)
        .where(eq(schema.consentNotices.id, noticeId))
        .returning();
    if (result.length === 0) {
        return context.json({ error: "Consent notice not found" }, 404 as const);
    }
    return context.json({ message: "Consent notice deleted successfully" }, 200 as const);
}

