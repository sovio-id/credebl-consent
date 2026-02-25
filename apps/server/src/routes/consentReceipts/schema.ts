import { z } from "@hono/zod-openapi";

export const ErrorSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
});

export const createConsentReceiptResponseSchema = z.object({
  receiptId: z.string(),
});

export const fetchConsentReceiptResponseSchema = z.object({
  consent_receipts: z.object({
    id: z.string(),
    notice_id: z.string(),
    consent_id: z.string(),
    jws_payload: z.string(),
    issued_at: z.string().datetime(),
    delivered_at: z.string().datetime(),
    created_at: z.string().datetime(),
    updated_at: z.string().datetime(),
  })
});

// ,
//   consent_notices: z.object({
//     id: z.string(),
//     title: z.string(),
//     description: z.string(),
//     language: z.string(),
//     purposes: z.string(),
//     duration: z.string(),
//     policy_url: z.string(),
//     version: z.string(),
//     created_at: z.string().datetime(),
//     updated_at: z.string().datetime(),
//     organization_id: z.string(),
//     processing_data: z.string(),
//     data_processors: z.string(),
//     user_data: z.string(),
//   }),