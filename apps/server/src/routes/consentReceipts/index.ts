// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { OpenAPIHono } from "@hono/zod-openapi";
import { createPublicKey, verify } from "crypto";
import { Buffer } from "buffer";
import {
  createConsentReceiptRoute,
  deleteConsentReceiptRoute,
  getAllConsentReceiptsRoute,
  getConsentReceiptRoute,
  verifyConsentReceiptRoute,
  withdrawConsentReceiptRoute,
} from "./routes";
import { requireAdminAccess } from "@/auth";
import {
  createConsentReceiptHandler,
  deleteConsentReceiptHandler,
  getAllConsentReceiptsHandler,
  getConsentReceiptHandler,
  verifyConsentReceiptHandler,
  withdrawConsentHandler,
} from "./handler";
import { HTTPException } from "hono/http-exception";

const app = new OpenAPIHono();

async function requireSignatureAuth(c: any, next: any) {
  const keyId = c.req.header("x-key-id");
  const signature = c.req.header("x-signature");
  const timestamp = c.req.header("x-timestamp");

  if (!keyId || !signature || !timestamp) {
    throw new HTTPException(401, {
      message:
        "Missing required signature headers (x-key-id, x-signature, x-timestamp)",
    });
  }

  const MAX_TIMESTAMP_DIFF_MS = 5 * 60 * 1000; // 5 minutes
  const timeDiff = Math.abs(Date.now() - parseInt(timestamp));
  if (timeDiff > MAX_TIMESTAMP_DIFF_MS) {
    throw new HTTPException(401, { message: "Request expired" });
  }

  const clientKeysEnv = process.env.CLIENT_PUBLIC_KEYS;
  if (!clientKeysEnv) {
    throw new HTTPException(500, {
      message: "Server config missing CLIENT_PUBLIC_KEYS",
    });
  }

  let publicKeys;
  try {
    publicKeys = JSON.parse(clientKeysEnv);
  } catch {
    throw new HTTPException(500, { message: "Invalid CLIENT_PUBLIC_KEYS" });
  }

  const pubKeyBase64 = publicKeys[keyId];
  if (!pubKeyBase64)
    throw new HTTPException(401, { message: "Invalid key ID" });

  try {
    const bodyArrayBuffer = await c.req.raw.clone().arrayBuffer();
    const rawBody = Buffer.from(bodyArrayBuffer).toString("utf-8");
    const payloadToVerify = `${timestamp}.${rawBody}`;

    const publicKey = createPublicKey(
      Buffer.from(pubKeyBase64, "base64").toString("utf-8"),
    );
    const algorithm =
      publicKey.asymmetricKeyType === "ed25519" ? null : "sha256";
    const isVerified = verify(
      algorithm,
      Buffer.from(payloadToVerify),
      publicKey,
      Buffer.from(signature, "base64"),
    );

    if (!isVerified)
      throw new HTTPException(401, { message: "Invalid signature" });
  } catch (err: any) {
    throw new HTTPException(401, { message: "Failed to verify signature" });
  }

  c.set("user", { id: keyId });
  await next();
}

app.use(createConsentReceiptRoute.getRoutingPath(), async (c, next) => {
  if (c.req.method === "POST") {
    // return requireSignatureAuth(c, next);
    const publicKeyId = process.env.ACTIVE_CLIENT_PUBLIC_KEY_ID;
    c.set("user", { id: publicKeyId, rawPayload: {} });
  }
  await next();
});
app.openapi(createConsentReceiptRoute, createConsentReceiptHandler);

app.use(getConsentReceiptRoute.getRoutingPath(), async (c, next) => {
  if (c.req.method === "GET") return requireAdminAccess(c, next);
  await next();
});
app.openapi(getConsentReceiptRoute, getConsentReceiptHandler);

app.use(getAllConsentReceiptsRoute.getRoutingPath(), async (c, next) => {
  if (c.req.method === "GET") return requireAdminAccess(c, next);
  await next();
});
app.openapi(getAllConsentReceiptsRoute, getAllConsentReceiptsHandler);

app.use(deleteConsentReceiptRoute.getRoutingPath(), async (c, next) => {
  if (c.req.method === "DELETE") return requireAdminAccess(c, next);
  await next();
});
app.openapi(deleteConsentReceiptRoute, deleteConsentReceiptHandler);

app.use(withdrawConsentReceiptRoute.getRoutingPath(), async (c, next) => {
  if (c.req.method === "POST") {
    // return requireSignatureAuth(c, next);
    const publicKeyId = process.env.ACTIVE_CLIENT_PUBLIC_KEY_ID;
    c.set("user", {
      id: publicKeyId,
      rawPayload: {},
    });
  }
  await next();
});
app.openapi(withdrawConsentReceiptRoute, withdrawConsentHandler);

// app.use(verifyConsentReceiptRoute.getRoutingPath(), async (c, next) => {
//     if (c.req.method === "POST") return requireAdminAccess(c, next);
//     await next();
// });
// app.openapi(verifyConsentReceiptRoute, verifyConsentReceiptHandler)

export default app;
