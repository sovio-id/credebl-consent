// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { createRoute, z } from "@hono/zod-openapi";
import {
  createConsentNoticeResponseSchema,
  ErrorSchema,
  getConsentNoticeResponseSchema,
} from "./schema";

const nonEmptyString = z.string().min(1, "Required field");
const oauth2Schema = z.object({
  type: z.literal("oauth2"),
  config: z.object({
    tokenUrl: z.string().url("Invalid token URL"),
    clientId: nonEmptyString,
    clientSecret: nonEmptyString,
  }),
});

const apiKeySchema = z.object({
  type: z.literal("apiKey"),
  config: z.object({
    in: z.enum(["header", "query"]),
    name: nonEmptyString,
    apiKey: nonEmptyString
  })
});


const createConsentNoticeSchema = z.object({
  title: z.string().min(1).max(255).openapi({
    description: "The title of the consent notice",
    example: "Consent Notice for Age Verification",
  }),
  description: z.string().min(1).max(1000).openapi({
    description: "A detailed description of the consent notice",
    example:
      "This notice explains how your verifiable credential data will be processed for age verification purposes.",
  }),
  language: z.string().min(2).max(10).openapi({
    description: "The language of the consent notice (e.g., 'en', 'fr')",
    example: "en",
  }),
  purposes: z.string().min(1).max(1000).openapi({
    description: "The purposes for which the consent is being collected",
    example: "Age verification, marketing communications",
  }),
  validity_duration: z.string().min(1).max(100).openapi({
    description: "The validity_duration for which the consent is valid",
    example: "PT24H",
  }),
  privacy_notice: z.string().url().openapi({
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
  data_controller: z
    .object({
      organizationName: z.string().min(1),
      role: z.string().min(1),
      jurisdiction: z.string().min(1),
    })
    .openapi({
      description: "Information about data controller",
      example: {
        organizationName: "Health Foundation",
        role: "dpv:DataController",
        jurisdiction: "IN",
      },
    }),
  data_processors: z
    .array(
      z.object({
        organizationName: z.string().min(1),
        role: z.string().min(1),
        withdrawal_method: z.url(),
        acquisition_method: z.url(),
        authenticationConfig: z.discriminatedUnion("type", [oauth2Schema, apiKeySchema]).optional().nullable(),
      }),
    )
    .min(1)
    .openapi({
      description: "Information about the data processors involved",
      example: [
        {
          organizationName: "BLR Airport",
          role: "dpv:DataProcessor",
          withdrawal_method: "https://blr-airport.in/api/consent/withdraw",
          acquisition_method:
            "https://blr-airport.in/api/consent/acquisition",
          authenticationConfig: {
            type: "oauth2",
            config: {
              tokenUrl: "https://example.com/oauth/token",
              clientId: "organization-client-id",
              clientSecret: "organization-client-secret",
            },
          },
        },
      ],
    }),

  pii_information: z
    .array(z.string().min(1).max(1000))
    .min(1)
    .openapi({
      description: "Information about the user data being collected",
      example: ["fullName", "age_over_18"],
    }),
  privacy_rights: z.string().min(1).max(1000).openapi({
    description:
      "Information about the rights of the Data Principal related to consent withdrawal, data access, correction, and deletion.",
    example: "Right to withdraw consent at any time",
  }),
  processing_rules: z
    .object({
      allowed: z.array(
        z.object({
          operation: z.string().min(1),
          description: z.string().min(1),
        }),
      ),
      prohibited: z.array(
        z.object({
          operation: z.string().min(1),
          description: z.string().min(1),
        }),
      ),
    })
    .openapi({
      description: "Allowed and prohibited data processing operations",
      example: {
        allowed: [
          {
            operation: "dpv:Collect",
            description: "We will collect your facial biometric data",
          },
          {
            operation: "dpv:Verify",
            description: "We will use your data for identity verification",
          },
        ],
        prohibited: [
          {
            operation: "dpv:Sell",
            description: "We will NOT sell your personal data",
          },
          {
            operation: "dpv:Share",
            description:
              "We will NOT share your data with third parties for marketing",
          },
        ],
      },
    }),
});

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
    query: z.object({
      noticeCode: z
        .string()
        .regex(/^CN-[A-Z0-9]{8}$/)
        .optional(),
    }),
    body: {
      content: {
        "application/json": {
          schema: createConsentNoticeSchema,
        },
      },
      description: "Create consent notice request body",
      required: true,
    },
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
    403: {
      description: "Forbidden - You do not have access to this organization",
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

export const getConsentNoticeRoute = createRoute({
  method: "get",
  path: "/{noticeAttribute}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Notices"],
  summary: "Get a specific consent notice",
  description: "Retrieves a specific consent notice by its ID or notice code.",
  request: {
    params: z.object({
      noticeAttribute: z
        .string()
        .uuid("Invalid noticeAttribute format. Must be a valid UUID")
        .or(z.string().regex(/^CN-[A-Z0-9]{8}$/))
        .openapi({
          param: { name: "noticeAttribute", in: "path" },
          example: "550e8400-e29b-41d4-a716-446655440000",
        }),
    }),
    query: z.object({
      transactionId: z.string().optional(),
    }),
  },
  responses: {
    200: {
      description: "Consent notice retrieved successfully",
      content: {
        "application/json": {
          schema: getConsentNoticeResponseSchema,
        },
      },
    },
    404: {
      description: "Not found - Consent notice not found",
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

// export const getConsentNoticeByNoticeCodeRoute = createRoute({
//   method: "get",
//   path: "/by/{noticeCode}",
//   security: [
//     {
//       bearerAuth: [],
//     },
//   ],
//   tags: ["Consent Notices"],
//   summary: "Get a specific consent notice",
//   description: "Retrieves a specific consent notice by its notice code.",
//   request: {
//     params: z.object({
//       noticeCode: z
//         .string()
//         .uuid("Invalid noticeCode format. Must be a valid UUID")
//         .openapi({
//           param: { name: "noticeCode", in: "path" },
//           example: "550e8400-e29b-41d4-a716-446655440000",
//         }),
//     }),
//   },
//   responses: {
//     200: {
//       description: "Consent notice retrieved successfully",
//       content: {
//         "application/json": {
//           schema: getConsentNoticeResponseSchema,
//         },
//       },
//     },
//     404: {
//       description: "Not found - Consent notice not found",
//       content: {
//         "application/json": {
//           schema: ErrorSchema,
//         },
//       },
//     },
//     500: {
//       description: "Internal server error",
//       content: {
//         "application/json": {
//           schema: ErrorSchema,
//         },
//       },
//     },
//   },
// });

export const getAllConsentNoticesRoute = createRoute({
  method: "get",
  path: "/all/{orgId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Notices"],
  summary: "Get all consent notices",
  description: "Retrieves all consent notices.",
  request: {
    params: z.object({
      orgId: z
        .string()
        .uuid("Invalid orgId format. Must be a valid UUID")
        .openapi({
          example: "550e8400-e29b-41d4-a716-446655440000",
        }),
    }),
    query: z.object({
      pageNumber: z.coerce.number().int().min(1).default(1),

      pageSize: z.coerce.number().int().min(1).max(50).default(10),
      search: z.string().optional(),
    }),
  },
  responses: {
    200: {
      description: "Consent notices retrieved successfully",
      content: {
        "application/json": {
          schema: z.array(getConsentNoticeResponseSchema),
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

export const updateConsentNoticeRoute = createRoute({
  method: "put",
  path: "/{noticeId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Notices"],
  summary: "Update a specific consent notice",
  description: "Updates a specific consent notice by its ID.",
  request: {
    params: z.object({
      noticeId: z
        .string()
        .uuid("Invalid noticeId format. Must be a valid UUID")
        .openapi({
          param: { name: "noticeId", in: "path" },
          example: "550e8400-e29b-41d4-a716-446655440000",
        }),
    }),
    body: {
      content: {
        "application/json": {
          schema: createConsentNoticeSchema,
        },
      },
      description: "Update consent notice request body",
      required: true,
    },
  },
  responses: {
    200: {
      description: "Consent notice updated successfully",
      content: {
        "application/json": {
          schema: getConsentNoticeResponseSchema,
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
      description: "Not found - Consent notice not found",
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

export const deleteConsentNoticeRoute = createRoute({
  method: "delete",
  path: "/{noticeId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Notices"],
  summary: "Delete a specific consent notice",
  description: "Deletes a specific consent notice by its ID.",
  request: {
    params: z.object({
      noticeId: z
        .string()
        .uuid("Invalid noticeId format. Must be a valid UUID")
        .openapi({
          param: { name: "noticeId", in: "path" },
          example: "550e8400-e29b-41d4-a716-446655440000",
        }),
    }),
  },
  responses: {
    204: {
      description: "Consent notice deleted successfully",
    },
    404: {
      description: "Not found - Consent notice not found",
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
