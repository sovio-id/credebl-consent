import { z } from "@hono/zod-openapi";

export const ErrorSchema = z.object({
	error: z.string(),
	message: z.string().optional(),
});

export const createConsentNoticeResponseSchema = z.object({
    noticeId: z.string(),
});