import { createRoute, z } from "@hono/zod-openapi";
import { createConsentNoticeResponseSchema, ErrorSchema } from "./schema";


const createConsentNoticeSchema = z.object({
  title: z.string().min(1).max(255).openapi({
    description: "The title of the consent notice",
    example: "Consent Notice for Age Verification",
  }),
  description: z.string().min(1).max(1000).openapi({
    description: "A detailed description of the consent notice",
    example:"This notice explains how your verifiable credential data will be processed for age verification purposes.",
  }),
  language: z.string().min(2).max(10).openapi({
    description: "The language of the consent notice (e.g., 'en', 'fr')",
    example: "en",
  }),
purposes: z.string().min(1).max(1000).openapi({
    description: "The purposes for which the consent is being collected",
    example: "Age verification, marketing communications",
  }),
duration: z.string().min(1).max(100).openapi({
    description: "The duration for which the consent is valid",
    example: "1 year",
  }),
policy_url: z.string().url().openapi({
    description: "The URL of the policy document",
    example: "https://example.com/policy",
  }),
version: z.string().min(1).max(50).openapi({
    description: "The version of the consent notice",
    example: "1.0",
  }),
processing_data: z.string().min(1).max(1000).openapi({
    description: "Details about how the data will be processed",
    example: "AWS cloud service",
  }),
data_processors: z.string().min(1).max(1000).openapi({
    description: "Information about the data processors involved",
    example: "Airport, Immigration department.",
  }),
user_data: z.string().min(1).max(1000).openapi({
    description: "Information about the user data being collected",
    example: "fullName, age_over_18",
  }),
})

export const createConsentNoticeRoute = createRoute({
  method: "post",
  path: "/{orgId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Notices"],
  summary: "Create a new consent notice",
  description: "Creates a new consent notice.",
  request: {
    params: z.object({
			orgId: z
				.string()
				.uuid("Invalid orgId format. Must be a valid UUID")
				.openapi({
					param: { name: "orgId", in: "path" },
					example: "550e8400-e29b-41d4-a716-446655440000",
				}),
		}),
    body:{
			content: {
				"application/json": {
					schema: createConsentNoticeSchema,
				},
			},
			description: "Create consent notice request body",
			required: true,
		}
  },
  responses: {
    201: {
      description: "Consent notice created successfully",
      content: {
        "application/json": {
          schema: createConsentNoticeResponseSchema,
        },
      },
    },
    400: {
      description:
        "Bad request - Invalid appIdentifierId or request parameters",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    404: {
      description: "Not found - Resource not found",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
    500: {
      description: "Internal server error",
      content: {
        "application/json": {
          schema: ErrorSchema,
        },
      },
    },
  },
});
