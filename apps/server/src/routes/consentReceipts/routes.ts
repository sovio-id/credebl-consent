// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { createRoute, z } from "@hono/zod-openapi";
import {
  createConsentReceiptResponseSchema,
  ErrorSchema,
  fetchConsentReceiptResponseSchema,
} from "./schema";

const ConsentStatusEnum = z
  .enum(["consent given", "consent withdrawn", "consent reject"])
  .openapi({
    example: "consent given",
    description: "This status represent the user accept the consent or not",
  });

const verifyConsentReceipt = z.object({
  controllerSignature: z.string().openapi({
    example:
      "eyJyZWNlaXB0SGFzaCI6Ijg2YTIxYjgzMGE1Y2Y2ZTBiNzU3ODZiNDQ3NDQ5ZGNlM2I2ZTBiMTAzMDVkM2Q1ZjI4NWYwMGY5NjMyZjViODIiLCJ0aW1lc3RhbXAiOjE3NzQ1ODk5NDc2MDl9.eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsInNpZ25lZEJ5IjoiRGlnaVlhdHJhQ01TIiwic2lnbmF0dXJlLXR5cGUiOiJyZWNlaXB0LWhhc2gifQ.R8rtZsMTvB3L4HkXuQ9UBXlDf8VaY9gBK7LdYZ-u8YO5qerSJV27jiywkdM7w68jZpsIaQVWXZmSnqQ55CKGtQ",
    description:
      "It should be a controller signature which includes the receipt hash.",
  }),
  controllerPublicKey: z.string().openapi({
    example: "",
    description:
      "It should controller signature you get this in consent receipt creation time.",
  }),
  algorithm: z.string().openapi({
    example: "",
    description: "Algorithm that used for verification.",
  }),
});

const withdrawConsentBody = z.object({
  consentRecordJWT: z.string().openapi({
    example:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
  }),
});
const createConsentReceiptSchema = z.object({
  transactionId: z
    .string()
    .uuid("Invalid transactionId format. Must be a valid UUID")
    .openapi({
      example: "550e8400-e29b-41d4-a716-446655440000",
    }),
  // consent_id: z.string().openapi({
  //   example: "urn:uuid:8f3a2b60-2c4b-4f3b-9a1a-781d8e4a1111",
  // }),
  consentRecordJWT: z.string().openapi({
    example:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
  }),
  // consentRecordHash: z.string().openapi({
  //   example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c",
  // }),
  // userSignature: z.object({
  //   protected: z.string().openapi({
  //     example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
  //     description: "Base64URL-encoded protected header",
  //   }),
  //   payload: z.string().openapi({
  //     example: "eyJ1c2VySWQiOiIxMjM0NSJ9",
  //     description: "Base64URL-encoded payload",
  //   }),
  //   signature: z.string().openapi({
  //     example: "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk",
  //     description: "Base64URL-encoded signature",
  //   }),
  // }),
  consentStatus: ConsentStatusEnum,
});

export const createConsentReceiptRoute = createRoute({
  method: "post",
  path: "/",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "Create a consent receipt",
  description: "Creates a new consent receipt based on the provided data.",
  request: {
    body: {
      content: {
        "application/json": {
          schema: createConsentReceiptSchema,
        },
      },
      description: "Create consent receipt request body",
      required: true,
    },
    query: z.object({
      consentNoticeId: z
        .string()
        .nonempty("Please provide the consent notice id"),
    }),
  },
  responses: {
    201: {
      description: "Consent receipt created successfully",
      content: {
        "application/json": {
          schema: createConsentReceiptResponseSchema,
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
      description:
        "Not found - Consent notice not found or related resource not found",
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

export const getConsentReceiptRoute = createRoute({
  method: "get",
  path: "/{receiptId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "Get a consent receipt by ID",
  description: "Retrieves a specific consent receipt by its ID.",
  request: {
    params: z.object({
      receiptId: z
        .string()
        .uuid("Invalid receiptId format. Must be a valid UUID"),
    }),
  },
  responses: {
    200: {
      description: "Consent receipt retrieved successfully",
      content: {
        "application/json": {
          schema: fetchConsentReceiptResponseSchema,
        },
      },
    },
    404: {
      description: "Not found - Consent receipt not found",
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

export const getAllConsentReceiptsRoute = createRoute({
  method: "get",
  path: "/all/{noticeId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "Get all consent receipts",
  description: "Retrieves all consent receipts.",
  request: {
    params: z.object({
      noticeId: z
        .string()
        .uuid("Invalid noticeId format. Must be a valid UUID"),
    }),
  },
  responses: {
    200: {
      description: "Consent receipts retrieved successfully",
      content: {
        "application/json": {
          schema: z.array(fetchConsentReceiptResponseSchema),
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

export const deleteConsentReceiptRoute = createRoute({
  method: "delete",
  path: "/{receiptId}",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "Delete a consent receipt",
  description: "Deletes a specific consent receipt by its ID.",
  request: {
    params: z.object({
      receiptId: z
        .string()
        .uuid("Invalid receiptId format. Must be a valid UUID"),
    }),
  },
  responses: {
    204: {
      description: "Consent receipt deleted successfully",
    },
    404: {
      description: "Not found - Consent receipt not found",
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

export const verifyConsentReceiptRoute = createRoute({
  method: "post",
  path: "/verify",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "verify a consent receipt",
  description: "Verify provided consent receipt.",
  request: {
    body: {
      content: {
        "application/json": {
          schema: verifyConsentReceipt,
        },
      },
      description: "Verify consent receipt request body",
      required: true,
    },
    query: z.object({
      consentNoticeId: z
        .string()
        .nonempty("Please provide the consent notice id"),
    }),
  },
  responses: {
    201: {
      description: "Consent receipt created successfully",
      content: {
        "application/json": {
          schema: createConsentReceiptResponseSchema,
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
      description:
        "Not found - Consent notice not found or related resource not found",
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

export const withdrawConsentReceiptRoute = createRoute({
  method: "post",
  path: "/withdraw",
  security: [
    {
      bearerAuth: [],
    },
  ],
  tags: ["Consent Receipts"],
  summary: "Withdraw a consent receipt",
  description: "Withdraw specific consent receipt.",
  request: {
    body: {
      content: {
        "application/json": {
          schema: withdrawConsentBody,
        },
      },
      description: "Withdraw consent receipt request body",
      required: true,
    },
    query: z.object({
      transactionId: z.string().uuid("Invalid transactionId format. Must be a valid UUID").nonempty("Please provide the transaction id"),
    }),
  },
  responses: {
    201: {
      description: "Consent receipt withdraw successfully",
      content: {
        "application/json": {
          schema: createConsentReceiptResponseSchema,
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
      description:
        "Not found - Consent receipt not found or related resource not found",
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
