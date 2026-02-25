import { jwtAuth, requireAdminAccess } from "@/auth";
import { OpenAPIHono } from "@hono/zod-openapi";
import { createConsentReceiptRoute, deleteConsentReceiptRoute, getAllConsentReceiptsRoute, getConsentReceiptRoute } from "./routes";
import { eq } from "drizzle-orm";
import db, { schema } from "@consent-management-service/db";

export const consentReceiptRoutes: OpenAPIHono = new OpenAPIHono();
consentReceiptRoutes.use('*', jwtAuth);

// Store consent receipt in the database
// fetch all consent receipts for an organization add filter by notice_id and consent_id add pagination support.


consentReceiptRoutes.use(createConsentReceiptRoute.getRoutingPath(), requireAdminAccess)
consentReceiptRoutes.openapi(createConsentReceiptRoute, async (context) => {
    console.log("Received request to create consent receipt");
    const body=context.req.valid("json");
    const [insertedRow] = await db.insert(schema.consentReceipts).values({
        ...body,
        issued_at: new Date(body.issued_at),
        delivered_at: new Date(body.delivered_at),
    }).returning();
    return context.json({ receiptId: String(insertedRow?.id) }, 201);
});

consentReceiptRoutes.use(getConsentReceiptRoute.getRoutingPath(), requireAdminAccess)
consentReceiptRoutes.openapi(getConsentReceiptRoute, async (context) => {
    const { receiptId } = context.req.valid("param");
    // const receipt = await db
    //     .selectDistinct()
    //     .from(schema.consentReceipts)
    //     .leftJoin(
    //         schema.consentNotices,
    //         eq(schema.consentReceipts.notice_id, schema.consentNotices.id)
    //     )
    //     .where(eq(schema.consentReceipts.id, receiptId));
    const receipt = await db.query.consentReceipts.findFirst({
  where: eq(schema.consentReceipts.id, receiptId),
})
    console.log(`Fetched consent receipt with ID ${receiptId}:`, receipt);
    if (!receipt) {
        return context.json({ error: "Consent receipt not found" }, 404 as const);
    }
    return context.json(receipt as any, 200 as const);
});


consentReceiptRoutes.use(getAllConsentReceiptsRoute.getRoutingPath(), requireAdminAccess)
consentReceiptRoutes.openapi(getAllConsentReceiptsRoute, async (context) => {
    console.log("Received request to fetch all consent receipts for notice");
    const { noticeId } = context.req.valid("param");
    console.log(`Fetching consent receipts for notice ID: ${noticeId}`);
    const receipts = await db
        .select()
        .from(schema.consentReceipts)
        .where(eq(schema.consentReceipts.notice_id, noticeId));
    console.log(`Fetched ${receipts.length} consent receipts for notice ID ${noticeId}`);
    return context.json(receipts as any, 200 as const);
});

consentReceiptRoutes.use(deleteConsentReceiptRoute.getRoutingPath(), requireAdminAccess)
consentReceiptRoutes.openapi(deleteConsentReceiptRoute, async (context) => {
    const { receiptId } = context.req.valid("param");
    const deletedRows = await db.delete(schema.consentReceipts).where(eq(schema.consentReceipts.id, receiptId)).returning();
    if (deletedRows.length === 0) {
        return context.json({ error: "Consent receipt not found" }, 404 as const);
    }
    return context.json({ message: "Consent receipt deleted successfully" }, 200 as const);
});