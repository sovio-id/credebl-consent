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
export type KeyAlgorithm = "ES256" | "EdDSA" | "RS256";
// export function createHmacFast(message: string, secret: string) {
//   return createHmac("sha256", secret).update(message).digest("hex");
// }
// export async function createHmacSHA256(
//   message: string,
//   secret: string,
// ): Promise<string> {
//   const encoder = new TextEncoder();

//   const key = await crypto.subtle.importKey(
//     "raw",
//     encoder.encode(secret),
//     {
//       name: "HMAC",
//       hash: "SHA-256",
//     },
//     false,
//     ["sign"],
//   );
//   console.log("Key::", key);
//   const signature = await crypto.subtle.sign(
//     "HMAC",
//     key,
//     encoder.encode(message),
//   );

//   // Convert ArrayBuffer → Hex string
//   return Buffer.from(signature).toString("hex");
// }
// function base64UrlDecode(data: string): Uint8Array {
//   const buffer = Buffer.from(data, "base64url");
//   return new Uint8Array(buffer);
// }
// function base64UrlEncode(data: string | Uint8Array): string {
//   const buffer =
//     typeof data === "string" ? Buffer.from(data) : Buffer.from(data);
//   return buffer.toString("base64url");
// }
// async function verify(
//   jws: any,
//   publicKey: Uint8Array,
//   algorithm: any,
// ): Promise<boolean> {
//   if (algorithm === "EdDSA") {
//     try {
//       console.log("publicKey::", publicKey);
//       const joseKey = await importSPKI(
//         Buffer.from(publicKey).toString("utf-8"),
//         "EdDSA",
//       );
//       console.log("joseKey", joseKey);
//       const jwsStr = `${jws.protected}.${jws.payload}.${jws.signature}`;
//       await jwtVerify(jwsStr, joseKey);
//       return true;
//     } catch (error) {
//       console.error("Signature verification failed", error);
//       return false;
//     }
//   }
//   const signInput = `${jws.protected}.${jws.payload}`;
//   const signInputBytes = Buffer.from(signInput);
//   const signature = base64UrlDecode(jws.signature);

//   if (algorithm === "ES256") {
//     const ecPubKey = createPublicKey(Buffer.from(publicKey).toString());
//     const verifier = createVerify("SHA256");
//     verifier.update(signInputBytes);
//     return verifier.verify(
//       { key: ecPubKey, dsaEncoding: "ieee-p1363" },
//       signature,
//     );
//   } else if (algorithm === "RS256") {
//     const rsaPubKey = createPublicKey(Buffer.from(publicKey).toString());
//     const verifier = createVerify("RSA-SHA256");
//     verifier.update(signInputBytes);
//     return verifier.verify(rsaPubKey, signature);
//   }
//   throw new Error(`Unsupported algorithm: ${algorithm}`);
// }

// async function verifyUserSignatureOnRecord(
//   record: any,
//   signature: any,
//   userDid: Uint8Array,
// ): Promise<boolean> {
//   if (!userDid) {
//     throw new Error("User public key not set. Call setUserPublicKey() first.");
//   }
//   return verify(signature, userDid, "EdDSA");
// }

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
  console.log("key", key);

  return crypto.subtle.verify(algorithm, key, signature, data);
}

async function verifySignature(
  did: string,
  userSignature: any,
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
  console.log("result:::", result);
  const verificationResult = await verifyJws(userSignature, result);
  console.log("user signature verification result", verificationResult);
  console.log("─".repeat(60));
  return verificationResult;
}

// async function decodePrivateKey(privateKey:string){
// if (!privateKey) {
//   throw new Error("PRIVATE_KEY_BASE64 missing");
// }

// // Convert Base64 → PEM
// const privateKeyPem = Buffer.from(privateKey, "base64").toString("utf8");
// console.log('privateKeyPem', privateKeyPem)
// // Create key object
// // const privateKeyResult = createPrivateKey({
// //   key: privateKeyPem,
// //   format: "pem",
// // });
// return privateKeyPem
// }

// async function signHash(
//   payload: Record<string, unknown>,
//   privateKey: string,
//   algorithm: KeyAlgorithm,
//   headers: Record<string, string> = {}
// ) {
//   // Canonicalize payload
//   const canonicalPayload = canonicalize(payload);
//   const payloadBytes = Buffer.from(canonicalPayload!);

//   // Decode Base64 private key from .env
//   const convertedPrivateKey = Buffer.from(privateKey, "base64").toString("utf8");

//   const joseHeaders = {
//     alg: algorithm,
//     typ: "JWT",
//     ...headers,
//   };

//   // Import key for jose
//   const joseKey = await importPKCS8(convertedPrivateKey, algorithm);

//   // Sign using JWS compact format
//   const jws = await new CompactSign(payloadBytes)
//     .setProtectedHeader(joseHeaders)
//     .sign(joseKey);

//   const [protectedHeader, payloadPart, signature] = jws.split(".");

//   return {
//     protected: protectedHeader,
//     payload: payloadPart,
//     signature: signature,
//   };
// }

export async function signJws(
  payload: Record<string, unknown>,
  privateKeyBase64: string,
  algorithm: KeyAlgorithm,
  headers: Record<string, unknown> = {},
) {
  // 1️⃣ Canonicalize payload
  const canonicalPayload = canonicalize(payload);
  if (!canonicalPayload) {
    throw new Error("Payload canonicalization failed");
  }

  const payloadBytes = Buffer.from(canonicalPayload);

  // 2️⃣ Decode private key from .env
  const privateKeyPem = Buffer.from(privateKeyBase64, "base64").toString(
    "utf8",
  );

  // 3️⃣ Import key for JOSE
  const key = await importPKCS8(privateKeyPem, algorithm);

  // 4️⃣ Create JWS
  const jws = await new CompactSign(payloadBytes)
    .setProtectedHeader({
      alg: algorithm,
      typ: "JWT",
      ...headers,
    })
    .sign(key);

  // 5️⃣ Split JWS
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

async function signReceiptHash(receiptHash: string): Promise<JwsSignature> {
  console.log("CONTROLLER_PRIVATE_KEY", process.env.CONTROLLER_PRIVATE_KEY);
  if (!process.env.CONTROLLER_PRIVATE_KEY) {
    throw new Error("Private key not available for signing");
  }

  const payload = { receiptHash, timestamp: Date.now() };

  return await signJws(
    payload as unknown as Record<string, unknown>,
    process.env.CONTROLLER_PRIVATE_KEY, // TODO: Currently we fetch from env later on we need to fetch dyanmic value.
    "ES256", // TODO: We need to check how we can fetch this algoritham
    {
      signedBy: "DigiYatraCMS",
      "signature-type": "receipt-hash",
    },
  );
}

export async function createConsentReceiptHandler(context: any) {
  const body = context.req.valid("json");
  const decodedToken: any = jwt.decode(body.jws_payload);

  // step-2: create hmac hash with received user did and generate the hash do sign using master secrate.
  const userDid: Uint8Array = Buffer.from(body.userPublicKey || "");
  if (!userDid) {
    return context.json(
      { error: "Invalid JWS payload: missing user DID" },
      400 as const,
    );
  }
  const verificationResult = await verifySignature(
    body.userPublicKey,
    body.userSignature,
  );
  if (!verificationResult) {
    return context.json(
      { error: "Failed in user signature verification" },
      400 as const,
    );
  }

  const consentReceiptData = {
    receiptId: `CR-${Date.now()}`,
    version: "1.0",
    issuedAt: new Date().toISOString(),

    consentRecordId: decodedToken.consentRecord.id,

    controller: decodedToken.consentRecord.dataController,

    dataSubject: {
      identifier: userDid,
    },

    purpose: decodedToken.consentRecord.purpose,

    personalData: decodedToken.consentRecord.personalData,

    validUntil: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  console.log("Constructed consent receipt data:", consentReceiptData);
  // generate receipt hash
  const generatedHash = await generateReceiptHash(consentReceiptData);
  console.log("generatedHash", generatedHash);
  console.log("=".repeat(60));
  const controllerSignature = await signReceiptHash(generatedHash);
  console.log('controllerSignature:::',controllerSignature)
  console.log("=".repeat(60));

  // generate signature of generated hash

  const HMAC_KEYS = JSON.parse(process.env.HMAC_KEYS!);
  const ACTIVE_KEY_ID = process.env.HMAC_ACTIVE_KEY_ID!;
  const secret = HMAC_KEYS[ACTIVE_KEY_ID];
  const receiptCanonical = canonicalize(consentReceiptData);
  const hmacValue = await generateHMAC(
    userDid.toString("utf-8"),
    receiptCanonical!,
    secret,
  );

  console.log("Generated signature for consent receipt:", hmacValue);

  // step-3: Generate the bundle with the hash and other details and store in db.
  const finalBundle = {
    walletSignature:body.userSignature,
    controllerSignature,
    consentRecord: decodedToken.consentRecord,
    consentReceipt: consentReceiptData,
    integrity: {
      method: "HMAC-SHA256", // It should be same as the method used in generateHMAC function
      keyId: ACTIVE_KEY_ID,
      value: hmacValue,
    },
  };
  const [insertedRow] = await db
    .insert(schema.consentReceipts)
    .values({
      ...body,
      issued_at: new Date(body.issued_at),
      delivered_at: new Date(body.delivered_at),
    })
    .returning();
  console.log("Inserted consent receipt into database:", insertedRow);
  return context.json(finalBundle, 201);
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
