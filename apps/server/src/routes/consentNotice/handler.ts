import db, { schema } from "@consent-management-service/db";
import { eq, getTableColumns, and, desc, count, or, ilike } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import z from "zod";

const nanoid = customAlphabet("ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 8);

async function createConsentNotice(context: any, noticeCode: string) {
  const consentNoticeCode = noticeCode ? noticeCode : `CN-${nanoid()}`;
  const { orgId } = context.req.valid("param");
  console.log("consentNoticeCode", consentNoticeCode);
  const body = context.req.valid("json");
  const [insertedRow] = await db
    .insert(schema.consentNotices)
    .values({ ...body, organization_id: orgId, notice_code: consentNoticeCode })
    .returning();
  return insertedRow;
}

// Handler function for creating a consent notice
export async function createConsentNoticeHandler(context: any) {
  console.log("Received request to create consent notice");
  const { orgId } = context.req.valid("param");
  const user = context.get("user");

  if (!user?.clientRoles || !(orgId in user.clientRoles)) {
    return context.json(
      { error: "Access denied. You do not have access to this organization." },
      403 as const,
    );
  }

  //   const { noticeCode } = context.req.valid("param");
  const { noticeCode } = context.req.valid("query");
  const body = context.req.valid("json");
  let noticeDetails: any = {};
  // check user pass notice code then check record exists with same version or not if record is created then throw error
  // if not then create new record with latest version
  // Question: if user provide use noticeId then should we generate record with that UUID or not?
  if (noticeCode) {
    console.log("---inside if");
    const notices = await db
      .select()
      .from(schema.consentNotices)
      .where(
        and(
          eq(schema.consentNotices.notice_code, noticeCode),
          eq(schema.consentNotices.version, body.version),
        ),
      );
    console.log("fetchNoticeByNoticeCode", notices);
    if (notices.length) {
      return context.json(
        { error: "Consent notice exists with same version" },
        404 as const,
      );
    }
    noticeDetails = await createConsentNotice(context, noticeCode);
    return context.json(
      {
        noticeId: String(noticeDetails.id),
        noticeByCodeURL: `${process.env.APP_URL}/api/consent-notice/${noticeDetails.notice_code}`,
        noticeByIdURL: `${process.env.APP_URL}/api/consent-notice/${noticeDetails.id}`,
      },
      201,
    );
  }
  noticeDetails = await createConsentNotice(context, noticeCode);
  return context.json(
    {
      noticeId: String(noticeDetails.id),
      noticeByCodeURL: `${process.env.APP_URL}/api/consent-notice/${noticeDetails.notice_code}`,
      noticeByIdURL: `${process.env.APP_URL}/api/consent-notice/${noticeDetails.id}`,
    },
    201,
  );
}

// Handler function for retrieving a consent notice by ID
export async function getConsentNoticeHandler(context: any) {
  const { noticeAttribute } = context.req.valid("param");
  console.log("noticeAttribute", noticeAttribute);
  const { transactionId } = context.req.valid("query");
  const { organization_id, created_at, updated_at, ...noticeColumns } =
    getTableColumns(schema.consentNotices);
  const isUUID = z.uuid().safeParse(noticeAttribute).success;
  const [notice] = await db
    .select(noticeColumns)
    .from(schema.consentNotices)
    .where(
      isUUID
        ? eq(schema.consentNotices.id, noticeAttribute)
        : eq(schema.consentNotices.notice_code, noticeAttribute),
    )
    .orderBy(desc(schema.consentNotices.version))
    .limit(1);
  if (!notice) {
    return context.json({ error: "Consent notice not found" }, 404 as const);
  }
  if (transactionId) {
    const result = {
      consent_notice: {...notice, consentNoticeUrl:`${process.env.APP_URL}/api/consent-notice/${notice.id}?transactionId=${transactionId}`},
      consent_submission_endpoint: `${process.env.APP_URL}/api/consent?consentNoticeId=${notice.id}`,
    };
    return context.json(result, 200 as const);
  }
  const txnId = crypto.randomUUID();
  const result = {
    consent_notice: {...notice, consentNoticeUrl:`${process.env.APP_URL}/api/consent-notice/${notice.id}?transactionId=${txnId}`},
    consent_submission_endpoint: `${process.env.APP_URL}/api/consent?consentNoticeId=${notice.id}`,
  };
  return context.json(result, 200 as const);
}

// Handler function for retrieving a consent notice by ID
// export async function getConsentNoticeByNoticeCodeHandler(context: any) {
//   const { noticeCode } = context.req.valid("param");
//   console.log("noticeCode", noticeCode);
//   const { organization_id, created_at, updated_at, ...noticeColumns } =
//     getTableColumns(schema.consentNotices);
//   const [notice] = await db
//     .select(noticeColumns)
//     .from(schema.consentNotices)
//     .where(eq(schema.consentNotices.notice_code, noticeCode));
//   if (!notice) {
//     return context.json(
//       { error: "Consent notice not found by notice code" },
//       404 as const,
//     );
//   }
//   return context.json(notice, 200 as const);
// }

// Handler function for retrieving all consent notices for an organization
export async function getAllConsentNoticesHandler(context: any) {
  const { orgId } = context.req.valid("param");
  const user = context.get("user");

  if (!user?.clientRoles || !(orgId in user.clientRoles)) {
    return context.json(
      { error: "Access denied. You do not have access to this organization." },
      403 as const,
    );
  }

  const { pageNumber, pageSize, search } = context.req.valid("query");
  const page = pageNumber || 1;
  const perPageSize = pageSize || 10;
  const offset = (page - 1) * perPageSize;
  const conditions = [eq(schema.consentNotices.organization_id, orgId)];

  if (search) {
    const searchCondition = or(
      ilike(schema.consentNotices.notice_code, `%${search}%`),
      ilike(schema.consentNotices.title, `%${search}%`),
    );

    if (searchCondition) {
      conditions.push(searchCondition);
    }
  }
  const notices = await db
    .select()
    .from(schema.consentNotices)
    .where(and(...conditions))
    .limit(perPageSize)
    .offset(offset);
  const [{ total } = { total: 0 }] = await db
    .select({ total: count() })
    .from(schema.consentNotices)
    .where(eq(schema.consentNotices.organization_id, orgId));
  const finalResult = {
    page,
    perPageSize,
    total,
    data: notices,
  };
  return context.json(finalResult, 200 as const);
}

// Handler function for updating a consent notice by ID
export async function updateConsentNoticeHandler(context: any) {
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
export async function deleteConsentNoticeHandler(context: any) {
  const { noticeId } = context.req.valid("param");
  const result = await db
    .delete(schema.consentNotices)
    .where(eq(schema.consentNotices.id, noticeId))
    .returning();
  if (result.length === 0) {
    return context.json({ error: "Consent notice not found" }, 404 as const);
  }
  return context.json(
    { message: "Consent notice deleted successfully" },
    200 as const,
  );
}
