// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { z } from "@hono/zod-openapi";

export const ErrorSchema = z.object({
  error: z.string(),
  message: z.string().optional(),
});

export const createConsentNoticeResponseSchema = z.object({
  noticeId: z.string(),
});

export const getConsentNoticeResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  language: z.string(),
  purposes: z.string(),
  validity_duration: z.string(),
  privacy_notice: z.string(),
  version: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
  organization_id: z.string(),
  processing_data: z.string(),
  data_processors: z.string(),
  pii_information: z.string(),
});
