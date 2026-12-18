// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { eq } from "drizzle-orm";
import db, { schema } from "@consent-management-service/db";
import {
  createHash,
  createHmac,
  createPrivateKey,
  createPublicKey,
  createSign,
  createVerify,
} from "crypto";
import * as jwt from "jsonwebtoken";
import canonicalize from "canonicalize";
import { CompactSign, importPKCS8, importSPKI, jwtVerify, SignJWT } from "jose";
import { Resolver, type JsonWebKey } from "did-resolver";
import { getResolver as getKeyResolver } from "key-did-resolver";
import { getResolver as getWebResolver } from "web-did-resolver";
import bs58 from "bs58";
import { Buffer } from "buffer";

interface JwsSignature {
  protected: string | undefined;
  payload: string | undefined;
  signature: string | undefined;
}
interface ConsentRecord {
  id: string;
  created_at: Date;
  updated_at: Date;
  status: string;
  transactionId: string;
  noticeId: string;
  record: unknown;
}
export type ConsentStatusEvent = {
  entity_id: string;
  event_time: string; // ISO string
  event_type: string;
  event_state: ConsentRecordStatus;
  validity_duration: string; // ISO 8601 duration (e.g., PT24H)
};
export type KeyAlgorithm = "ES256" | "EdDSA" | "RS256";
enum ConsentRecordStatus {
  CONSENT_GIVEN = "consent given",
  CONSENT_REJECT = "consent reject",
  CONSENT_WITHDRAW = "consent withdraw",
}
async function generateHMAC(userDid: string, payload: string, secret: string) {
  const userSecret = createHmac("sha256", secret).update(userDid).digest();
  const signature = createHmac("sha256", userSecret)
    .update(JSON.stringify(payload))
    .digest("hex");
  return signature;
}
function toBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}
function parseCompactJws(jwsString: string) {
  const parts = jwsString.split(".");

  if (parts.length !== 3) {
    throw new Error("Invalid JWS format");
  }

  const [protectedHeader, payload, signature] = parts;

  return {
    protected: protectedHeader,
    payload,
    signature,
  };
}
async function verifyJws(jws: any, jwk: JsonWebKey): Promise<boolean> {
  const header = JSON.parse(Buffer.from(jws.protected, "base64url").toString());
  const signingInput = `${jws.protected}.${jws.payload}`;
  const data = new TextEncoder().encode(signingInput);
  const signature = Buffer.from(jws.signature, "base64url");
  console.log("signature", signature);
  let algorithm: any;

  if (header.alg === "EdDSA") {
    algorithm = { name: "Ed25519" };
  } else if (header.alg === "ES256") {
    algorithm = { name: "ECDSA", hash: "SHA-256" };
  } else if (header.alg === "RS256") {
    algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  } else {
    throw new Error("Unsupported algorithm");
  }

  const key = await crypto.subtle.importKey("jwk", jwk, algorithm, false, [
    "verify",
  ]);
  return crypto.subtle.verify(algorithm, key, signature, data);
}

async function verifySignature(
  did: string,
  consentRecordJWT: any,
): Promise<boolean> {
  const resolver = new Resolver({
    ...getKeyResolver(),
    ...getWebResolver(),
  });
  let result: any = "";
  const resolvedDidDetails = await resolver.resolve(did);
  if (!resolvedDidDetails.didDocument) {
    throw new Error("DID resolution failed");
  }
  const didDocument = resolvedDidDetails?.didDocument;
  if (didDocument.verificationMethod) {
    if (didDocument.verificationMethod[0]?.publicKeyJwk)
      result = didDocument.verificationMethod[0]?.publicKeyJwk;

    if (didDocument.verificationMethod[0]?.publicKeyBase58) {
      const raw = bs58.decode(
        didDocument.verificationMethod[0]?.publicKeyBase58,
      );
      result = {
        kty: "OKP",
        crv: "Ed25519",
        x: toBase64Url(raw),
      };
    }
  }
  const jwsObject = parseCompactJws(consentRecordJWT);
  const verificationResult = await verifyJws(jwsObject, result);
  console.log("user signature verification result", verificationResult);
  console.log("─".repeat(60));
  return verificationResult;
}

export async function signJws(
  payload: Record<string, unknown>,
  privateKeyBase64: string,
  algorithm: KeyAlgorithm,
  headers: Record<string, unknown> = {},
) {
  // Canonicalize payload
  const canonicalPayload = canonicalize(payload);
  if (!canonicalPayload) {
    throw new Error("Payload canonicalization failed");
  }

  const payloadBytes = Buffer.from(canonicalPayload);

  // Decode private key from .env
  const privateKeyPem = Buffer.from(privateKeyBase64, "base64").toString(
    "utf8",
  );

  // Import key for JOSE
  const key = await importPKCS8(privateKeyPem, algorithm);

  // Create JWS
  const jws = await new CompactSign(payloadBytes)
    .setProtectedHeader({
      alg: algorithm,
      typ: "JWT",
      ...headers,
    })
    .sign(key);

  // Split JWS
  //Todo: Remove this split and return direct jws value
  const [protectedHeader, payloadPart, signature] = jws.split(".");

  return {
    protected: protectedHeader,
    payload: payloadPart,
    signature,
  };
}

function getReceiptWithoutProof(receipt: any): Record<string, unknown> {
  const { proof, ...receiptWithoutProof } = receipt as unknown as Record<
    string,
    unknown
  >;
  return receiptWithoutProof;
}

async function generateReceiptHash(receipt: any): Promise<string> {
  const receiptWithoutProof = getReceiptWithoutProof(receipt);
  const canonicalJson = canonicalize(
    receiptWithoutProof as unknown as Record<string, unknown>,
  );
  return createHash("sha256")
    .update(JSON.stringify(canonicalJson))
    .digest("hex");
}

async function signReceipt(
  receiptDetails: unknown | Record<string, unknown>,
  controllerDetails: Record<string, unknown>,
): Promise<JwsSignature> {
  if (!process.env.CONTROLLER_PRIVATE_KEY) {
    throw new Error("Private key not available for signing");
  }
  const payload = { receipt: receiptDetails, timestamp: Date.now() };

  return await signJws(
    payload as unknown as Record<string, unknown>,
    process.env.CONTROLLER_PRIVATE_KEY, // TODO: Currently we fetch from env later on we need to fetch dynamic value.
    "ES256", // TODO: We need to check how we can fetch this algorithm
    {
      signedBy: controllerDetails.organizationName,
      "signature-type": "receipt-hash",
    },
  );
}

async function storeConsentRecord(
  payload: any,
): Promise<ConsentRecord | undefined> {
  try {
    const [insertedRow] = await db
      .insert(schema.consentRecords)
      .values(payload)
      .returning();

    return insertedRow;
  } catch (error: any) {
    const dbError = error?.cause;

    if (dbError?.code === "23505") {
      console.log("Duplicate consent record detected");
      return undefined;
    }

    throw error;
  }
}
async function callConsentEndpoint(
  url: string,
  payload: { consentReceiptJWS: any },
  accessToken?: string,
): Promise<unknown> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  try {
    console.log(`Calling consent endpoint at ${url} with payload: ${JSON.stringify(payload)}`, payload);
     console.log(`Calling consent endpoint with headers:`, headers);
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    console.log(
      `Received response from consent endpoint at ${url}: `,
      response.status,
    );
    if (!(response.status == 200 || response.status == 201)) {
      throw new Error(
        `Failed to call consent endpoint: ${response.statusText}`,
      );
    }

    return response.json();
  } catch (error) {
    console.error(
      `Error calling consent endpoint at ${url}: ${JSON.stringify(error)}`,
      error,
    );
    throw error;
  }
}

async function handleDataProcessorAcquisitionRequests(
  dataProcessorDetails: any,
  payload: { consentReceiptJWS: any; transactionId: string },
) {
  const results = await Promise.all(
    dataProcessorDetails.map(async (item: any) => {
      if (item.authenticationConfig && item.authenticationConfig !== "none") {
        // Implement flow to call the API with authentication
      }
      if (
        !item.authenticationConfig ||
        (item.authenticationConfig && item.authenticationConfig === "none")
      ) {
        console.log(
          `Processing Consent AcquisitionRequests for data processor: ${item.organizationName}`,
        );
        return await callConsentEndpoint(item.acquisition_method, payload);
      }
    }),
  );
  return results;
}

async function handleDataProcessorConsentWithdrawRequests(
  dataProcessorDetails: any,
  payload: { consentReceiptJWS: any; transactionId: string },
) {
  console.log("inside the handle data processor");
  const results = await Promise.all(
    dataProcessorDetails.map(async (item: any) => {
      if (item.authenticationConfig && item.authenticationConfig !== "none") {
        // Implement flow to call the API with authentication
      }
      if (
        !item.authenticationConfig ||
        (item.authenticationConfig && item.authenticationConfig === "none")
      ) {
        console.log(
          `Processing Consent Withdrawal Requests for data processor: ${item.organizationName}`,
        );
        return await callConsentEndpoint(item.withdrawal_method, payload);
      }
    }),
  );
  return results;
}

async function fetchConsentRecordById(consentRecordId: string) {
  return await db.query.consentRecords.findFirst({
    where: eq(schema.consentRecords.id, consentRecordId),
  });
}

export async function createConsentReceiptHandler(context: any) {
  const body = context.req.valid("json");
  const user = context.get("user");
  const { consentNoticeId } = context.req.valid("query");
  const decodedConsentRecord: any = jwt.decode(body.consentRecordJWT);
  const userDID = decodedConsentRecord.consentRecord.dataPrincipal.id;
  // step-2: create hmac hash with received user did and generate the hash do sign using master secrete.
  const didBuffer: Uint8Array = Buffer.from(userDID || "");
  if (!didBuffer) {
    return context.json(
      { error: "Invalid JWS payload: missing user DID" },
      400 as const,
    );
  }
  const verificationResult = await verifySignature(
    userDID,
    body.consentRecordJWT,
  );
  if (!verificationResult) {
    return context.json(
      { error: "Failed in user signature verification" },
      400 as const,
    );
  }
  console.log("=".repeat(60));
  console.log("user verification done");
  console.log("=".repeat(60));
  // Store consent record in DB
  // Validate the transaction Id
  const isClientCredentials =
    !!user.rawPayload?.client_id && !user.rawPayload?.resource_access;
  const consentRecordDetails = {
    id: decodedConsentRecord.consentRecord.consentId,
    transactionId: body.transactionId,
    noticeId: consentNoticeId,
    record: decodedConsentRecord.consentRecord,
    status: body.consentStatus,
    createdBy: isClientCredentials ? user.rawPayload.client_id : user.id,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const HMAC_KEYS = JSON.parse(process.env.HMAC_KEYS!);
  const ACTIVE_KEY_ID = process.env.HMAC_ACTIVE_KEY_ID!;
  const secret = HMAC_KEYS[ACTIVE_KEY_ID];
  const receiptCanonical = canonicalize(decodedConsentRecord);
  const hmacValue = await generateHMAC(
    didBuffer.toString("utf-8"),
    receiptCanonical!,
    secret,
  );
  console.log("=".repeat(60));
  console.log("HMAC creation done");
  console.log("=".repeat(60));
  const hours = Number(process.env.VALID_UNTIL_HOURS);
  const consentReceiptData = {
    receiptId: `CR-${Date.now()}`,
    version: "1.0",
    issuedAt: new Date().toISOString(),

    consentRecordId: decodedConsentRecord.consentRecord.consentId,

    controller: decodedConsentRecord.consentRecord.dataController,

    dataSubject: {
      identifier: userDID,
    },

    purpose: decodedConsentRecord.consentRecord.purpose,

    personalData: decodedConsentRecord.consentRecord.personalData,
    event: decodedConsentRecord.consentRecord.event,
    validUntil: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
    integrity: {
      method: "HMAC-SHA256", // It should be same as the method used in generateHMAC function
      keyId: ACTIVE_KEY_ID,
      value: hmacValue,
    },
  };

  // generate receipt hash
  // const generatedHash = await generateReceiptHash(consentReceiptData);
  // console.log("generatedHash", generatedHash);
  console.log("=".repeat(60));
  const consentReceiptJWS = await signReceipt(
    consentReceiptData,
    decodedConsentRecord.consentRecord.dataController,
  );
  console.log("controller Signature generated:::");
  const mergedControllerSign = `${consentReceiptJWS.protected}.${consentReceiptJWS.payload}.${consentReceiptJWS.signature}`;
  console.log("=".repeat(60));

  // step-3: Generate the bundle with the hash and other details and store in db.
  const finalBundle = {
    // walletSignature: body.consentRecordJWT,
    consentReceiptJWS: mergedControllerSign,
    // consentRecord: decodedConsentRecord.consentRecord,
    // consentReceipt: consentReceiptData,
  };
  // Call data processor endpoints to send the receipt details
  // Fetch consent record from DB
  const consentNoticeDetails = await db.query.consentNotices.findFirst({
    where: eq(schema.consentNotices.id, consentNoticeId),
  });
  if (!consentNoticeDetails) {
    return context.json({ error: "consent notice not found" }, 404 as const);
  }
  const dataProcessorResult = await handleDataProcessorAcquisitionRequests(
    consentNoticeDetails?.data_processors,
    {
      consentReceiptJWS: finalBundle.consentReceiptJWS,
      transactionId: body.transactionId,
    },
  );

  if (dataProcessorResult) {
    console.log("=".repeat(60));
    console.log("Storing the details in DB");
    console.log("=".repeat(60));
    const storedConsentRecords = await storeConsentRecord(consentRecordDetails);
    if (!storedConsentRecords) {
      return context.json(
        { error: "Consent record already exists." },
        409 as const,
      );
    }
    const [insertedRow] = await db
      .insert(schema.consentReceipts)
      .values({
        ...body,
        consent_id: decodedConsentRecord.consentRecord.consentId,
        notice_id: consentNoticeId,
        status: body.consentStatus,
      })
      .returning();
    return context.json(finalBundle, 201);
  }
  return context.json({ error: "Internal server error" }, 500 as const);
}

export async function getConsentReceiptHandler(context: any) {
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
  });
  console.log(`Fetched consent receipt with ID ${receiptId}:`, receipt);
  if (!receipt) {
    return context.json({ error: "Consent receipt not found" }, 404 as const);
  }
  return context.json(receipt as any, 200 as const);
}

export async function getAllConsentReceiptsHandler(context: any) {
  console.log("Received request to fetch all consent receipts for notice");
  const { noticeId } = context.req.valid("param");
  console.log(`Fetching consent receipts for notice ID: ${noticeId}`);
  const receipts = await db
    .select()
    .from(schema.consentReceipts)
    .where(eq(schema.consentReceipts.notice_id, noticeId));
  console.log(
    `Fetched ${receipts.length} consent receipts for notice ID ${noticeId}`,
  );
  return context.json(receipts as any, 200 as const);
}

export async function deleteConsentReceiptHandler(context: any) {
  const { receiptId } = context.req.valid("param");
  const deletedRows = await db
    .delete(schema.consentReceipts)
    .where(eq(schema.consentReceipts.id, receiptId))
    .returning();
  if (deletedRows.length === 0) {
    return context.json({ error: "Consent receipt not found" }, 404 as const);
  }
  return context.json(
    { message: "Consent receipt deleted successfully" },
    200 as const,
  );
}

export async function withdrawConsentHandler(context: any) {
  // Input : transaction id, signed consent record with event consent withdraw
  // fetch consent record details from table
  // Need to check the status of the consent is not reject if reject throw error
  // Also check if status is already present the latest status is withdraw
  const body = context.req.valid("json");
  const { transactionId } = context.req.valid("query");
  console.log("body:::", body);
  console.log("transactionId", transactionId);
  const decodedConsentRecord: any = jwt.decode(body.consentRecordJWT);
  const userDID = decodedConsentRecord.consentRecord.dataPrincipal.id;
  const didBuffer: Uint8Array = Buffer.from(userDID || "");
  if (!didBuffer) {
    return context.json(
      { error: "Invalid JWS payload: missing user DID" },
      400 as const,
    );
  }

  const verificationResult = await verifySignature(
    userDID,
    body.consentRecordJWT,
  );
  if (!verificationResult) {
    return context.json(
      { error: "Failed in user signature verification" },
      400 as const,
    );
  }
  console.log("=".repeat(60));
  console.log("user verification done");
  console.log("=".repeat(60));

  const consentRecordDetails = await fetchConsentRecordById(
    decodedConsentRecord.consentRecord.consentId,
  );
  if (!consentRecordDetails) {
    return context.json(
      { error: "Requested consent record details not found" },
      404 as const,
    );
  }
  const recordEvents: ConsentStatusEvent[] | undefined = (
    consentRecordDetails.record as { event?: ConsentStatusEvent[] }
  )?.event;
  const hasRejectedOrWithdrawn = recordEvents?.some(
    (item) =>
      item.event_state === ConsentRecordStatus.CONSENT_REJECT ||
      item.event_state === ConsentRecordStatus.CONSENT_WITHDRAW,
  );
  console.log("hasRejectedOrWithdrawn", hasRejectedOrWithdrawn);
  if (hasRejectedOrWithdrawn) {
    return context.json(
      { error: "Requested consent record is already rejected or withdrawn" },
      400 as const,
    );
  }
  // Todo:Add validation for checking provided record has consent given and consent withdraw both

  const HMAC_KEYS = JSON.parse(process.env.HMAC_KEYS!);
  const ACTIVE_KEY_ID = process.env.HMAC_ACTIVE_KEY_ID!;
  const secret = HMAC_KEYS[ACTIVE_KEY_ID];
  const receiptCanonical = canonicalize(decodedConsentRecord);
  const hmacValue = await generateHMAC(
    didBuffer.toString("utf-8"),
    receiptCanonical!,
    secret,
  );
  console.log("=".repeat(60));
  console.log("HMAC creation done");
  console.log("=".repeat(60));
  console.log("hmacValue", hmacValue);

  const hours = Number(process.env.VALID_UNTIL_HOURS);
  const consentReceiptData = {
    receiptId: `CR-${Date.now()}`,
    version: "1.0",
    issuedAt: new Date().toISOString(),

    consentRecordId: decodedConsentRecord.consentRecord.consentId,

    controller: decodedConsentRecord.consentRecord.dataController,

    dataSubject: {
      identifier: userDID,
    },

    purpose: decodedConsentRecord.consentRecord.purpose,

    personalData: decodedConsentRecord.consentRecord.personalData,
    event: decodedConsentRecord.consentRecord.event,
    validUntil: new Date(Date.now() + hours * 60 * 60 * 1000).toISOString(),
    integrity: {
      method: "HMAC-SHA256", // It should be same as the method used in generateHMAC function
      keyId: ACTIVE_KEY_ID,
      value: hmacValue,
    },
  };
  const consentReceiptJWS = await signReceipt(
    consentReceiptData,
    decodedConsentRecord.consentRecord.dataController,
  );
  console.log("controller Signature generated:::");
  const mergedControllerSign = `${consentReceiptJWS.protected}.${consentReceiptJWS.payload}.${consentReceiptJWS.signature}`;
  console.log("=".repeat(60));
  // Call data processor withdraw endpoints
  const consentNoticeDetails = await db.query.consentNotices.findFirst({
    where: eq(schema.consentNotices.id, consentRecordDetails.noticeId),
  });
  if (!consentNoticeDetails) {
    return context.json({ error: "consent notice not found" }, 404 as const);
  }
  const dataProcessorResult = await handleDataProcessorConsentWithdrawRequests(
    consentNoticeDetails?.data_processors,
    {
      consentReceiptJWS: mergedControllerSign,
      transactionId: transactionId,
    },
  );
  console.log("=".repeat(60));
  console.log("Data processor call done");
  console.log("=".repeat(60));
  if (dataProcessorResult) {
    // Update the DB with latest status and event
    const [updatedConsentRecord] = await db
      .update(schema.consentRecords)
      .set({
        record: decodedConsentRecord.consentRecord,
        status: ConsentRecordStatus.CONSENT_WITHDRAW,
        updated_at: new Date(),
      })
      .where(
        eq(
          schema.consentRecords.id,
          decodedConsentRecord.consentRecord.consentId,
        ),
      )
      .returning();
    if (!updatedConsentRecord) {
      return context.json(
        { error: "Failed to update the consent receipt" },
        400 as const,
      );
    }

    const [updatedConsentReceipt] = await db
      .update(schema.consentReceipts)
      .set({
        consentRecordJWT: body.consentRecordJWT,
        status: ConsentRecordStatus.CONSENT_WITHDRAW,
        updated_at: new Date(),
      })
      .where(
        eq(
          schema.consentReceipts.consent_id,
          decodedConsentRecord.consentRecord.consentId,
        ),
      )
      .returning();
    if (!updatedConsentReceipt) {
      return context.json(
        { error: "Failed to update the consent receipt" },
        400 as const,
      );
    }
    console.log("=".repeat(60));
    console.log("Database updated");
    console.log("=".repeat(60));
    return context.json({ consentReceiptJWS: mergedControllerSign }, 201);
  }
  return context.json({ error: "Internal server error" }, 500 as const);
}

export function verifyConsentReceiptHandler(context: any) {
  // Verify

  return context.json("Verification implementation is work in progress", 201);
}
