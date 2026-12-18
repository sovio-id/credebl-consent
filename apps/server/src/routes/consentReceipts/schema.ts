// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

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
    consentRecordJWT: z.string(),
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