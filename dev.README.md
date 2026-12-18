# CREDEBL Platform — Consent management service

---

## Table of Contents
1. [Overview](#1-Overview)
2. [Sequence diagram](#2-Sequence-diagram)
3. [Setup](#3-Setup)
4. [Prerequisite](#4-Prerequisite)
5. [Authentication](#5-Authentication)
6. [Consent notice](#6-Consent-notice)
- 6.1 [Create consent notice](#61-Create-consent-notice)
- 6.2 [Fetch consent notice](#62-Fetch-consent-notice)
7. [Consent receipt](#7-Consent-receipt)
- 7.1 [Create consent receipt or submit consent record](#71-Create-consent-receipt-or-submit-consent-record)
- 7.2 [Consent withdraw](#72-Consent-withdraw)
8. [Work in progress](#8-Work-in-progress)

---
## 1. Overview
This service includes modules for handling consent-related operations such as creating consent notices, generating consent receipts, and managing consent withdrawal through dedicated endpoints.
This service was developed with reference to **[ISO/IEC TS 27560](https://www.iso.org/obp/ui/en/#iso:std:iso-iec:ts:27560:ed-1:v1:en)** and the **[Data Privacy Vocabulary (DPV)](https://w3c.github.io/dpv/guides/consent-27560)** to ensure alignment with global standards and best practices for consent and privacy management.


---
## 2. Sequence diagram


![CMSWorkflow](docs/sequence-diagram.png)


---
## 3. Setup
 ### Environment Variables

Use the following environment variables to configure and run the Consent Management application:

```env id="env-full"
# Application
CORS_ORIGIN=        # Endpoints allowed to call this service
APP_URL=            # Application endpoint
PORT=               # Application port

# Database
DATABASE_URL=       # Platform database URL
DATABASE_SCHEMA=    # Database schema for this service

# Keycloak (Local)
LOCAL_KEYCLOAK_URL=http://localhost:8080
LOCAL_KEYCLOAK_REALM=<realm-name>

# Keycloak (QA)
QA_KEYCLOAK_URL=<qa-keycloak-url>
QA_KEYCLOAK_REALM=<qa-realm-name>

# Keycloak (DEV)
DEV_KEYCLOAK_URL=<dev-keycloak-url>
DEV_KEYCLOAK_REALM=<dev-realm-name>

# Keycloak (PROD)
PROD_KEYCLOAK_URL=<prod-keycloak-url>
PROD_KEYCLOAK_REALM=<prod-realm-name>

# Instance Mode (DEV | QA | PROD)
INSTANCE_MODE=DEV

# HMAC Configuration
HMAC_KEYS=
HMAC_ACTIVE_KEY_ID=

# Controller Signing Key
CONTROLLER_PRIVATE_KEY=

# Consent Configuration
VALID_UNTIL_HOURS=

# Client public keys (JSON object of key id to base64-encoded public key)
CLIENT_PUBLIC_KEYS=
# Active client public key id from CLIENT_PUBLIC_KEYS
ACTIVE_CLIENT_PUBLIC_KEY_ID=

# AWS Configuration (WIP)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
```

---

## Details

### Keycloak Configuration

Used for authentication and authorization across environments (Local, DEV, QA, PROD).

* Each environment requires its own **Keycloak URL** and **Realm**.
* Ensure the correct values are configured based on `INSTANCE_MODE`.

---

### HMAC Configuration

```env
HMAC_KEYS={"local-hmac-2026-q1":"<base64-secret>","local-hmac-2026-q2":"<base64-secret>"}
HMAC_ACTIVE_KEY_ID=local-hmac-2026-q1
```

* **HMAC_KEYS**:
  JSON object mapping key IDs to Base64-encoded secrets.
  Used to generate HMAC hashes for **consent records**, ensuring integrity and tamper protection.
  Use below command for generate the key
```bash
  openssl rand -base64 32
```

* **HMAC_ACTIVE_KEY_ID**:
  Specifies which key is currently used for generating HMACs.

* **Usage in Consent Flow**:

  * Generate HMAC for consent records
  * Validate integrity during verification
  * Support audit and trust between systems

* **Key Rotation**:
  Add a new key to HMAC_KEYS and update HMAC_ACTIVE_KEY_ID to mark it as active without deleting old keys, ensuring previously generated HMAC/JWT values can still be verified.

---

### Controller Signing Key (JWT Signing)

```env
CONTROLLER_PRIVATE_KEY=<base64-encoded-private-key>
```

* **CONTROLLER_PRIVATE_KEY**:
  Base64-encoded private key used to sign consent receipt JWTs.
Provide your private key in a `.pem` file and generate the value using the command below.

* **How to Generate**:

```bash
base64 private_key.pem | tr -d '\n'
```

* **Usage in Consent Flow**:

  * Sign consent receipt JWTs issued by the data controller
  * Ensure authenticity and non-repudiation
---

### Consent Configuration

* **VALID_UNTIL_HOURS**:
  Defines the validity duration (in hours) in consent receipts.
---

### AWS Configuration (Work in Progress)

```env
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_REGION=
```

* **Purpose**:
  Will be used to store **data processor authentication details** securely (e.g., in AWS Secrets Manager).

* **Current Status**:
  ⚠️ This feature is **work in progress**. No values are required at the moment.

* **Future Usage**:

  * Secure storage of processor credentials
  * Dynamic retrieval during API calls
  * Avoid hardcoding sensitive data

---
## 4. Prerequisite
### Data Processor endpoints
For testing data processor integration, you need to create a sample application that exposes the following APIs:

#### Acquisition Method
  Endpoint to receive the **signed consent receipt JWT** when a user provides consent.
  Please refer below details for request and response
- **URL:** `/consent/acquisition`
- **Method:** `POST`
- **Request Body:** 
```
{
    "consentReceiptJWT":"eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIn0.eyJjb25zZW50UmVjb3JkIjp7IkBjb250ZXh0Ijp7ImRwdiI6Imh0dHBzOi8vdzNpZC5vcmcvZHB2IyIsInBkIjoiaHR0cHM6Ly93M2lkLm9yZy9kcHYvcGQjIn0sImNvbnNlbnRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsInZlcnNpb24iOiIxLjAiLCJldmVudCI6W3siZXZlbnRfdGltZSI6IjIwMjYtMDQtMDFUMDc6MDM6MTAuODIxWiIsInZhbGlkaXR5X2R1cmF0aW9uIjoiUFQyNEgiLCJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgZ2l2ZW4ifV0sImNvbnNlbnRUaW1lc3RhbXAiOiIyMDI2LTA0LTAxVDA3OjAzOjEwLjgyMVoiLCJleHBpcnlUaW1lc3RhbXAiOiIyMDI2LTA0LTAyVDA3OjAzOjEwLjgyMVoiLCJhY3F1aXNpdGlvbl9tZXRob2QiOiJodHRwczovL2Rldi1jb25zZW50LnNvdmlvLmlkL2FwaS9jb25zZW50LXJlY2VpcHQ_Y29uc2VudE5vdGljZUlkPTE3MTIxYjRlLWE0YzYtNGU0My1iMWIxLTEzMjRmYjIzNzI1ZiIsImRhdGFQcmluY2lwYWwiOnsiaWQiOiJkaWQ6a2V5Ono2TWt0VFVYRHpOV1prRWN3N1U0WWNHWnVvdTNzc0ZYa0dKYXRwaTI2c3pMeFR6UiIsInJvbGUiOiJkcHY6RGF0YVN1YmplY3QifSwiZGF0YUNvbnRyb2xsZXIiOnsib3JnYW5pemF0aW9uTmFtZSI6IlNlY3VyZSBBY2Nlc3MgUHZ0IEx0ZCIsInJvbGUiOiJkcHY6RGF0YUNvbnRyb2xsZXIiLCJqdXJpc2RpY3Rpb24iOiJJTiJ9LCJkYXRhUHJvY2Vzc29ycyI6W3sib3JnYW5pemF0aW9uTmFtZSI6IkV2ZW50IE1hbmFnZW1lbnQgQ28uIiwicm9sZSI6ImRwdjpEYXRhUHJvY2Vzc29yIn1dLCJwdXJwb3NlIjp7ImRwdlB1cnBvc2UiOiJkcHY6QWdlVmVyaWZpY2F0aW9uIiwiZGVzY3JpcHRpb24iOiJUaGlzIG5vdGljZSBleHBsYWlucyBob3cgeW91ciB2ZXJpZmlhYmxlIGNyZWRlbnRpYWwgZGF0YSB3aWxsIGJlIHByb2Nlc3NlZCBmb3IgYWdlIHZlcmlmaWNhdGlvbiBwdXJwb3Nlcy4ifSwibGVnYWxCYXNpcyI6ImRwdjpFeHBsaWNpdGx5RXhwcmVzc2VkQ29uc2VudCIsInBlcnNvbmFsRGF0YSI6W3sicGRDYXRlZ29yeSI6InBkOklkZW50aWZ5aW5nIiwiZWxlbWVudHMiOlsiZnVsbE5hbWUiXX0seyJwZENhdGVnb3J5IjoicGQ6QWdlIiwiZWxlbWVudHMiOlsiYWdlX292ZXJfMTgiXX1dLCJwcm9jZXNzaW5nIjp7Im9wZXJhdGlvbnMiOlsiZHB2OkNvbGxlY3QiLCJkcHY6QXNzZXNzIl0sInJldGVudGlvblBlcmlvZCI6IkR1cmF0aW9uIG9mIGNvbnNlbnQgKFBUMjRIKSIsInN0b3JhZ2VMb2NhdGlvbiI6IkFXUyJ9LCJ3aXRoZHJhd2FsIjp7ImF2YWlsYWJsZSI6dHJ1ZSwibWV0aG9kIjoiUmlnaHQgdG8gd2l0aGRyYXcgY29uc2VudCBhdCBhbnkgdGltZSIsImdsb2JhbFdpdGhkcmF3YWxFbmRwb2ludCI6Imh0dHBzOi8vZGV2LWNvbnNlbnQuc292aW8uaWQvYXBpL2NvbnNlbnQtcmVjZWlwdC93aXRoZHJhdz90cmFuc2FjdGlvbklkPTQyNDY1Y2MyLTZjOGUtNDQ4NC05NDU0LTAwMTFlM2I4ZWQ1MCJ9LCJwcm9vZiI6eyJ0eXBlIjoiSldTIiwiYWxnb3JpdGhtIjoiRWREU0EiLCJzaWduZWRCeSI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIn19fQ.CTKx47KzeKtOAuxbYZu4HBvIkrcB_2mp7zNLcnsobujHdf6SUc41lBU3DuTGQE9riZo1ZmNTRMg7DGbrj4FqDg"
}
```
- **Response**
```
{
    "status": "SUCCESS",
    "sessionId": "7e3bcb43-217f-44c7-9745-2f204bfa0276",
    "message": "Consent details store successfully"
}
```

#### Withdrawal Method
  Endpoint to receive the **signed consent receipt JWT with a withdrawal event** when a user withdraws consent.
  Please refer below details for request and response
  - **URL:** `/consent/withdraw`
- **Method:** `POST`
- **Request Body:**
```
{
    "consentReceiptJWT":"eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsInNpZ25lZEJ5IjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwic2lnbmF0dXJlLXR5cGUiOiJyZWNlaXB0LWhhc2gifQ.eyJyZWNlaXB0Ijp7ImNvbnNlbnRSZWNvcmRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsImNvbnRyb2xsZXIiOnsianVyaXNkaWN0aW9uIjoiSU4iLCJvcmdhbml6YXRpb25OYW1lIjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwicm9sZSI6ImRwdjpEYXRhQ29udHJvbGxlciJ9LCJkYXRhU3ViamVjdCI6eyJpZGVudGlmaWVyIjoiZGlkOmtleTp6Nk1rdFRVWER6Tldaa0VjdzdVNFljR1p1b3Uzc3NGWGtHSmF0cGkyNnN6THhUelIifSwiZXZlbnQiOlt7ImVudGl0eV9pZCI6IjViNjYyODAzLTkzYzQtNDVkYy1hMTg3LWUzOTM5N2ZmZDhmNSIsImV2ZW50X3N0YXRlIjoiY29uc2VudCBnaXZlbiIsImV2ZW50X3RpbWUiOiIyMDI2LTA0LTAxVDA3OjAzOjEwLjgyMVoiLCJ2YWxpZGl0eV9kdXJhdGlvbiI6IlBUMjRIIn0seyJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgd2l0aGRyYXciLCJldmVudF90aW1lIjoiMjAyNi0wNC0wMVQwNzowNDowNS4wMTNaIiwidmFsaWRpdHlfZHVyYXRpb24iOiJQMEQifV0sImludGVncml0eSI6eyJrZXlJZCI6InFhLWhtYWMtMjAyNi1xMSIsIm1ldGhvZCI6IkhNQUMtU0hBMjU2IiwidmFsdWUiOiJjZDhmNzkxMmY5NjE4N2E1MDVjYzc3YThhNDk4NjY3NTY5YmY0OTg4NzA4MDhmMzhlMDA3OTgxMmFmMzk2NTA1In0sImlzc3VlZEF0IjoiMjAyNi0wNC0wMVQwNzowNDowNS41NzBaIiwicGVyc29uYWxEYXRhIjpbeyJlbGVtZW50cyI6WyJmdWxsTmFtZSJdLCJwZENhdGVnb3J5IjoicGQ6SWRlbnRpZnlpbmcifSx7ImVsZW1lbnRzIjpbImFnZV9vdmVyXzE4Il0sInBkQ2F0ZWdvcnkiOiJwZDpBZ2UifV0sInB1cnBvc2UiOnsiZGVzY3JpcHRpb24iOiJUaGlzIG5vdGljZSBleHBsYWlucyBob3cgeW91ciB2ZXJpZmlhYmxlIGNyZWRlbnRpYWwgZGF0YSB3aWxsIGJlIHByb2Nlc3NlZCBmb3IgYWdlIHZlcmlmaWNhdGlvbiBwdXJwb3Nlcy4iLCJkcHZQdXJwb3NlIjoiZHB2OkFnZVZlcmlmaWNhdGlvbiJ9LCJyZWNlaXB0SWQiOiJDUi0xNzc1MDI3MDQ1NTcwIiwidmFsaWRVbnRpbCI6IjIwMjYtMDQtMDJUMDc6MDQ6MDUuNTcwWiIsInZlcnNpb24iOiIxLjAifSwidGltZXN0YW1wIjoxNzc1MDI3MDQ1NTcwfQ.2KGvFFt751-eVcXPWCyuEv30MBmirbVTAH0RfPHGNCrCLSXZoVCUeHCG-IkWrrf_Ri_LMcr4cSM1-TPHg_UbyA"
}
```
- **Response**
```
{
  "status": "SUCCESS",
  "sessionId": "7e3bcb43-217f-44c7-9745-2f204bfa0276",
  "message": "Consent withdraw successfully"
}
```
### Usage in Consent Flow

- These endpoints are configured during **consent notice creation**  
  (Inside `data_processors` object, `acquisition_method` and `withdrawal_method`).
- When a **data holder submits consent** to the Consent Management Service:
  - The service retrieves the configured data processor endpoints
  - Submit consent receipt JWT to the respective data processor for storage.




---
## 5. Authentication
These APIs are authenticated using the CREDEBL user’s token.
For calling the create consent receipt and consent withdrawal endpoints, you need to use the organization token (i.e., a token generated using the client ID and client secret). For other APIs, you can use the user token.

---
## 6. Consent notice
A consent notice is the initial step in the consent lifecycle, serving as a communication tool to inform a PII (Personally Identifiable Information) principal about the specifics of intended data processing

### 6.1 Create consent notice
Creates a consent notice for an organization.

**Endpoint**

```
POST /api/consent-notice/{orgId}
```
**Path Parameters**
| Parameter | Type | Required | Description |
|---|---|---|---|
| `orgId` | uuid | Yes | Use the `orgId` that you created on the platform. |

> **Important:** Ensure the data processor's `withdrawal_method` and `acquisition_method` are correct — these are used when creating the consent receipt and withdrawing consent.

**Request Body**

```json
{
  "title": "Consent Notice for Age Verification",
  "description": "This notice explains how your verifiable credential data will be processed for age verification purposes.",
  "language": "en",
  "purposes": "Age verification, marketing communications",
  "validity_duration": "PT24H",
  "privacy_notice": "https://example.com/policy",
  "version": "1.0",
  "processing_data": "AWS cloud service",
  "data_controller": {
    "organizationName": "Secure Access Pvt Ltd",
    "role": "dpv:DataController",
    "jurisdiction": "IN"
  },
  "data_processors": [
    {
      "organizationName": "Event Management Co.",
      "role": "dpv:DataProcessor",
      "withdrawal_method": "https://xyz-processor.com/consent/withdraw",
      "acquisition_method": "https://xyz-processor.com/consent/acquisition"
    }
  ],
  "pii_information": [
    "fullName",
    "age_over_18"
  ],
  "privacy_rights": "Right to withdraw consent at any time",
  "processing_rules": {
    "allowed": [
      {
        "operation": "dpv:Collect",
        "description": "We will collect your facial biometric data"
      },
      {
        "operation": "dpv:Verify",
        "description": "We will use your data for identity verification"
      }
    ],
    "prohibited": [
      {
        "operation": "dpv:Sell",
        "description": "We will NOT sell your personal data"
      },
      {
        "operation": "dpv:Share",
        "description": "We will NOT share your data with third parties for marketing"
      }
    ]
  }
}
```

**Response**
```json
{
  "noticeId": "ba1d648e-1c9d-40ff-bc58-8b2cebb35ab6",
  "noticeByCodeURL": "https://dev-consent.sovio.id/api/consent-notice/CN-IEZIAHID",
  "noticeByIdURL": "https://dev-consent.sovio.id/api/consent-notice/ba1d648e-1c9d-40ff-bc58-8b2cebb35ab6"
}
```

---

### 6.2 Fetch consent notice
Once the notice is created, the response will include two types of notice URLs:

* The noticeByCodeURL is used to fetch details by its code and returns the latest version of the consent notice.
* The noticeByIdURL is used to fetch a specific consent notice by its notice ID.

Both APIs are publicly accessible, and no authentication is required.

---
## 7. Consent receipt
A consent receipt is defined as an authoritative document or information issued to a PII principal as an acknowledgment of a consent record
It provides a reference to the specific record or contains a subset of information from that record.

### 7.1 Create consent receipt or submit consent record
**Endpoint**

```
POST /api/consent-receipt?consentNoticeId={consentNoticeId}

```
### Request Input
**Query Parameters**
| Parameter | Type | Required | Description |
|---|---|---|---|
| `consentNoticeId` | uuid | Yes | Use the id generated when creating the Consent Notice via the API. |

- In the **request body**, include:
  - **transactionId**:  
    The session ID obtained at the time of generating the proof request
  - **consentRecordJWT**:  
    Generated on the user side.  
    It transforms the raw Consent Notice into a structured **Consent Record**, including:
    - Data principal's DID  
    - Proof metadata  

### Generate Signed JWT (Consent Record)

```javascript id="gen-jwt"
const payload = JsonEncoder.toBuffer(record);

const jws = await jwsService.createJwsCompact(agent, {
  payload,
  keyId,
  protectedHeaderOptions: {
    alg: "EdDSA",
    typ: "JWT",
    kid: did,
  },
});
```

> **Note**: When a user want to rejects consent, generate a consent record with the **consent reject** event and set the `consentStatus` to **consent reject**.
> Example: 
 ```
{
  "event_time": "2026-04-01T07:03:10.821Z",
  "validity_duration": "PT24H",
  "entity_id": "5b662803-93c4-45dc-a187-e39397ffd8f5",
  "event_state": "consent given"
}
```

Sample Consent Record
```
{
  "consentRecord": {
    "@context": {
      "dpv": "https://w3id.org/dpv#",
      "pd": "https://w3id.org/dpv/pd#"
    },
    "consentId": "9d9b0599-ef3d-4217-ba70-391ede09871c",
    "version": "1.0",
    "event": [
      {
        "event_time": "2026-04-01T07:03:10.821Z",
        "validity_duration": "PT24H",
        "entity_id": "5b662803-93c4-45dc-a187-e39397ffd8f5",
        "event_state": "consent given"
      }
    ],
    "consentTimestamp": "2026-04-01T07:03:10.821Z",
    "expiryTimestamp": "2026-04-02T07:03:10.821Z",
    "acquisition_method": "https://dev-consent.sovio.id/api/consent-receipt?consentNoticeId=17121b4e-a4c6-4e43-b1b1-1324fb23725f",
    "dataPrincipal": {
      "id": "did:key:z6MktTUXDzNWZkEcw7U4YcGZuou3ssFXkGJatpi26szLxTzR",
      "role": "dpv:DataSubject"
    },
    "dataController": {
      "organizationName": "Secure Access Pvt Ltd",
      "role": "dpv:DataController",
      "jurisdiction": "IN"
    },
    "dataProcessors": [
      {
        "organizationName": "Event Management Co.",
        "role": "dpv:DataProcessor"
      }
    ],
    "purpose": {
      "dpvPurpose": "dpv:AgeVerification",
      "description": "This notice explains how your verifiable credential data will be processed for age verification purposes."
    },
    "legalBasis": "dpv:ExplicitlyExpressedConsent",
    "personalData": [
      {
        "pdCategory": "pd:Identifying",
        "elements": [
          "fullName"
        ]
      },
      {
        "pdCategory": "pd:Age",
        "elements": [
          "age_over_18"
        ]
      }
    ],
    "processing": {
      "operations": [
        "dpv:Collect",
        "dpv:Assess"
      ],
      "retentionPeriod": "Duration of consent (PT24H)",
      "storageLocation": "AWS"
    },
    "withdrawal": {
      "available": true,
      "method": "Right to withdraw consent at any time",
      "globalWithdrawalEndpoint": "https://dev-consent.sovio.id/api/consent-receipt/withdraw?transactionId=42465cc2-6c8e-4484-9454-0011e3b8ed50"
    },
    "proof": {
      "type": "JWS",
      "algorithm": "EdDSA",
      "signedBy": "did:key:z6MktTUXDzNWZkEcw7U4YcGZuou3ssFXkGJatpi26szLxTzR"
    }
  }
}
```


**Request Body**

```
{
  "transactionId": "576823bc-1f09-4d60-8abe-994d29693c96",
  "consentRecordJWT": "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIn0.eyJjb25zZW50UmVjb3JkIjp7IkBjb250ZXh0Ijp7ImRwdiI6Imh0dHBzOi8vdzNpZC5vcmcvZHB2IyIsInBkIjoiaHR0cHM6Ly93M2lkLm9yZy9kcHYvcGQjIn0sImNvbnNlbnRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsInZlcnNpb24iOiIxLjAiLCJldmVudCI6W3siZXZlbnRfdGltZSI6IjIwMjYtMDQtMDFUMDc6MDM6MTAuODIxWiIsInZhbGlkaXR5X2R1cmF0aW9uIjoiUFQyNEgiLCJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgZ2l2ZW4ifV0sImNvbnNlbnRUaW1lc3RhbXAiOiIyMDI2LTA0LTAxVDA3OjAzOjEwLjgyMVoiLCJleHBpcnlUaW1lc3RhbXAiOiIyMDI2LTA0LTAyVDA3OjAzOjEwLjgyMVoiLCJhY3F1aXNpdGlvbl9tZXRob2QiOiJodHRwczovL2Rldi1jb25zZW50LnNvdmlvLmlkL2FwaS9jb25zZW50LXJlY2VpcHQ_Y29uc2VudE5vdGljZUlkPTE3MTIxYjRlLWE0YzYtNGU0My1iMWIxLTEzMjRmYjIzNzI1ZiIsImRhdGFQcmluY2lwYWwiOnsiaWQiOiJkaWQ6a2V5Ono2TWt0VFVYRHpOV1prRWN3N1U0WWNHWnVvdTNzc0ZYa0dKYXRwaTI2c3pMeFR6UiIsInJvbGUiOiJkcHY6RGF0YVN1YmplY3QifSwiZGF0YUNvbnRyb2xsZXIiOnsib3JnYW5pemF0aW9uTmFtZSI6IlNlY3VyZSBBY2Nlc3MgUHZ0IEx0ZCIsInJvbGUiOiJkcHY6RGF0YUNvbnRyb2xsZXIiLCJqdXJpc2RpY3Rpb24iOiJJTiJ9LCJkYXRhUHJvY2Vzc29ycyI6W3sib3JnYW5pemF0aW9uTmFtZSI6IkV2ZW50IE1hbmFnZW1lbnQgQ28uIiwicm9sZSI6ImRwdjpEYXRhUHJvY2Vzc29yIn1dLCJwdXJwb3NlIjp7ImRwdlB1cnBvc2UiOiJkcHY6QWdlVmVyaWZpY2F0aW9uIiwiZGVzY3JpcHRpb24iOiJUaGlzIG5vdGljZSBleHBsYWlucyBob3cgeW91ciB2ZXJpZmlhYmxlIGNyZWRlbnRpYWwgZGF0YSB3aWxsIGJlIHByb2Nlc3NlZCBmb3IgYWdlIHZlcmlmaWNhdGlvbiBwdXJwb3Nlcy4ifSwibGVnYWxCYXNpcyI6ImRwdjpFeHBsaWNpdGx5RXhwcmVzc2VkQ29uc2VudCIsInBlcnNvbmFsRGF0YSI6W3sicGRDYXRlZ29yeSI6InBkOklkZW50aWZ5aW5nIiwiZWxlbWVudHMiOlsiZnVsbE5hbWUiXX0seyJwZENhdGVnb3J5IjoicGQ6QWdlIiwiZWxlbWVudHMiOlsiYWdlX292ZXJfMTgiXX1dLCJwcm9jZXNzaW5nIjp7Im9wZXJhdGlvbnMiOlsiZHB2OkNvbGxlY3QiLCJkcHY6QXNzZXNzIl0sInJldGVudGlvblBlcmlvZCI6IkR1cmF0aW9uIG9mIGNvbnNlbnQgKFBUMjRIKSIsInN0b3JhZ2VMb2NhdGlvbiI6IkFXUyJ9LCJ3aXRoZHJhd2FsIjp7ImF2YWlsYWJsZSI6dHJ1ZSwibWV0aG9kIjoiUmlnaHQgdG8gd2l0aGRyYXcgY29uc2VudCBhdCBhbnkgdGltZSIsImdsb2JhbFdpdGhkcmF3YWxFbmRwb2ludCI6Imh0dHBzOi8vZGV2LWNvbnNlbnQuc292aW8uaWQvYXBpL2NvbnNlbnQtcmVjZWlwdC93aXRoZHJhdz90cmFuc2FjdGlvbklkPTQyNDY1Y2MyLTZjOGUtNDQ4NC05NDU0LTAwMTFlM2I4ZWQ1MCJ9LCJwcm9vZiI6eyJ0eXBlIjoiSldTIiwiYWxnb3JpdGhtIjoiRWREU0EiLCJzaWduZWRCeSI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIn19fQ.CTKx47KzeKtOAuxbYZu4HBvIkrcB_2mp7zNLcnsobujHdf6SUc41lBU3DuTGQE9riZo1ZmNTRMg7DGbrj4FqDg",
  "consentStatus": "consent given"
}
```

**Response**
In the response you will get the controller signed consent receipt JWS

```
{
  "consentReceiptJWS": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsInNpZ25lZEJ5IjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwic2lnbmF0dXJlLXR5cGUiOiJyZWNlaXB0LWhhc2gifQ.eyJyZWNlaXB0Ijp7ImNvbnNlbnRSZWNvcmRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsImNvbnRyb2xsZXIiOnsianVyaXNkaWN0aW9uIjoiSU4iLCJvcmdhbml6YXRpb25OYW1lIjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwicm9sZSI6ImRwdjpEYXRhQ29udHJvbGxlciJ9LCJkYXRhU3ViamVjdCI6eyJpZGVudGlmaWVyIjoiZGlkOmtleTp6Nk1rdFRVWER6Tldaa0VjdzdVNFljR1p1b3Uzc3NGWGtHSmF0cGkyNnN6THhUelIifSwiZXZlbnQiOlt7ImVudGl0eV9pZCI6IjViNjYyODAzLTkzYzQtNDVkYy1hMTg3LWUzOTM5N2ZmZDhmNSIsImV2ZW50X3N0YXRlIjoiY29uc2VudCBnaXZlbiIsImV2ZW50X3RpbWUiOiIyMDI2LTA0LTAxVDA3OjAzOjEwLjgyMVoiLCJ2YWxpZGl0eV9kdXJhdGlvbiI6IlBUMjRIIn1dLCJpbnRlZ3JpdHkiOnsia2V5SWQiOiJxYS1obWFjLTIwMjYtcTEiLCJtZXRob2QiOiJITUFDLVNIQTI1NiIsInZhbHVlIjoiYWYxN2E3YjEwZDYwMDA0NzVmODQ5YzY5MThlYWMxMGNmZjM1MDMzYWJiNDFhMTIzZDFhNTA1ZGFiY2VjNjA3OCJ9LCJpc3N1ZWRBdCI6IjIwMjYtMDQtMDFUMDc6MDM6MzkuMjk3WiIsInBlcnNvbmFsRGF0YSI6W3siZWxlbWVudHMiOlsiZnVsbE5hbWUiXSwicGRDYXRlZ29yeSI6InBkOklkZW50aWZ5aW5nIn0seyJlbGVtZW50cyI6WyJhZ2Vfb3Zlcl8xOCJdLCJwZENhdGVnb3J5IjoicGQ6QWdlIn1dLCJwdXJwb3NlIjp7ImRlc2NyaXB0aW9uIjoiVGhpcyBub3RpY2UgZXhwbGFpbnMgaG93IHlvdXIgdmVyaWZpYWJsZSBjcmVkZW50aWFsIGRhdGEgd2lsbCBiZSBwcm9jZXNzZWQgZm9yIGFnZSB2ZXJpZmljYXRpb24gcHVycG9zZXMuIiwiZHB2UHVycG9zZSI6ImRwdjpBZ2VWZXJpZmljYXRpb24ifSwicmVjZWlwdElkIjoiQ1ItMTc3NTAyNzAxOTI5NyIsInZhbGlkVW50aWwiOiIyMDI2LTA0LTAyVDA3OjAzOjM5LjI5N1oiLCJ2ZXJzaW9uIjoiMS4wIn0sInRpbWVzdGFtcCI6MTc3NTAyNzAxOTI5N30.MVn5h_a-gcTeIDrirvt9nSkU5fAZnN7IvKIBa4Z42G6N_fQLCBge3IPOHbg90B76VHfj2Bqzb8zMQ6Qb9tJa_w"
}
```
---
### 7.2 Consent withdraw
For withdrawing consent, you need to generate a consent record by adding a new “consent withdraw” event. Use the same consent record ID that was used during the creation of the consent, as it should reference the same consent you want to withdraw.
**Endpoint**
```
api/consent-receipt/withdraw?transactionId={transactionId}
```

**Query Parameters**
| Parameter | Type | Required | Description |
|---|---|---|---|
| `transactionId` | uuid | Yes | The session ID obtained at the time of generating the request |

- In the **request body**, include:
  - **consentRecordJWT**:  
    Generated on the user side.  
    It transforms the raw Consent Notice into a structured **Consent Record**, including:
    - Data principal's DID  
    - Same consent Id that you want to withdraw
    - consent withdraw event
    - Proof metadata  

### Generate Signed JWT (Consent Record)

```javascript id="gen-jwt"
const payload = JsonEncoder.toBuffer(record);

const jws = await jwsService.createJwsCompact(agent, {
  payload,
  keyId,
  protectedHeaderOptions: {
    alg: "EdDSA",
    typ: "JWT",
    kid: did,
  },
});

```
Sample Consent  record
```
 {
  "consentRecord": {
    "@context": {
      "dpv": "https://w3id.org/dpv#",
      "pd": "https://w3id.org/dpv/pd#"
    },
    "consentId": "9d9b0599-ef3d-4217-ba70-391ede09871c",
    "version": "1.0",
    "event": [
      {
        "event_time": "2026-04-01T07:03:10.821Z",
        "validity_duration": "PT24H",
        "entity_id": "5b662803-93c4-45dc-a187-e39397ffd8f5",
        "event_state": "consent given"
      },
      {
        "event_time": "2026-04-01T07:04:05.013Z",
        "entity_id": "5b662803-93c4-45dc-a187-e39397ffd8f5",
        "event_state": "consent withdraw",
        "validity_duration": "P0D"
      }
    ],
    "consentTimestamp": "2026-04-01T07:03:10.821Z",
    "expiryTimestamp": "2026-04-02T07:03:10.821Z",
    "acquisition_method": "https://dev-consent.sovio.id/api/consent-receipt?consentNoticeId=17121b4e-a4c6-4e43-b1b1-1324fb23725f",
    "dataPrincipal": {
      "id": "did:key:z6MktTUXDzNWZkEcw7U4YcGZuou3ssFXkGJatpi26szLxTzR",
      "role": "dpv:DataSubject"
    },
    "dataController": {
      "organizationName": "Secure Access Pvt Ltd",
      "role": "dpv:DataController",
      "jurisdiction": "IN"
    },
    "dataProcessors": [
      {
        "organizationName": "Event Management Co.",
        "role": "dpv:DataProcessor"
      }
    ],
    "purpose": {
      "dpvPurpose": "dpv:AgeVerification",
      "description": "This notice explains how your verifiable credential data will be processed for age verification purposes."
    },
    "legalBasis": "dpv:ExplicitlyExpressedConsent",
    "personalData": [
      {
        "pdCategory": "pd:Identifying",
        "elements": [
          "fullName"
        ]
      },
      {
        "pdCategory": "pd:Age",
        "elements": [
          "age_over_18"
        ]
      }
    ],
    "processing": {
      "operations": [
        "dpv:Collect",
        "dpv:Assess"
      ],
      "retentionPeriod": "Duration of consent (PT24H)",
      "storageLocation": "AWS"
    },
    "withdrawal": {
      "available": true,
      "method": "Right to withdraw consent at any time",
      "globalWithdrawalEndpoint": "https://dev-consent.sovio.id/api/consent-receipt/withdraw?transactionId=42465cc2-6c8e-4484-9454-0011e3b8ed50"
    },
    "proof": {
      "type": "JWS",
      "algorithm": "EdDSA",
      "signedBy": "did:key:z6MktTUXDzNWZkEcw7U4YcGZuou3ssFXkGJatpi26szLxTzR"
    }
  }
}
```

**Request Body**

```
{
  "consentRecordJWT": "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCIsImtpZCI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIn0.eyJjb25zZW50UmVjb3JkIjp7IkBjb250ZXh0Ijp7ImRwdiI6Imh0dHBzOi8vdzNpZC5vcmcvZHB2IyIsInBkIjoiaHR0cHM6Ly93M2lkLm9yZy9kcHYvcGQjIn0sImNvbnNlbnRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsInZlcnNpb24iOiIxLjAiLCJldmVudCI6W3siZXZlbnRfdGltZSI6IjIwMjYtMDQtMDFUMDc6MDM6MTAuODIxWiIsInZhbGlkaXR5X2R1cmF0aW9uIjoiUFQyNEgiLCJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgZ2l2ZW4ifSx7ImV2ZW50X3RpbWUiOiIyMDI2LTA0LTAxVDA3OjA0OjA1LjAxM1oiLCJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgd2l0aGRyYXciLCJ2YWxpZGl0eV9kdXJhdGlvbiI6IlAwRCJ9XSwiY29uc2VudFRpbWVzdGFtcCI6IjIwMjYtMDQtMDFUMDc6MDM6MTAuODIxWiIsImV4cGlyeVRpbWVzdGFtcCI6IjIwMjYtMDQtMDJUMDc6MDM6MTAuODIxWiIsImFjcXVpc2l0aW9uX21ldGhvZCI6Imh0dHBzOi8vZGV2LWNvbnNlbnQuc292aW8uaWQvYXBpL2NvbnNlbnQtcmVjZWlwdD9jb25zZW50Tm90aWNlSWQ9MTcxMjFiNGUtYTRjNi00ZTQzLWIxYjEtMTMyNGZiMjM3MjVmIiwiZGF0YVByaW5jaXBhbCI6eyJpZCI6ImRpZDprZXk6ejZNa3RUVVhEek5XWmtFY3c3VTRZY0dadW91M3NzRlhrR0phdHBpMjZzekx4VHpSIiwicm9sZSI6ImRwdjpEYXRhU3ViamVjdCJ9LCJkYXRhQ29udHJvbGxlciI6eyJvcmdhbml6YXRpb25OYW1lIjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwicm9sZSI6ImRwdjpEYXRhQ29udHJvbGxlciIsImp1cmlzZGljdGlvbiI6IklOIn0sImRhdGFQcm9jZXNzb3JzIjpbeyJvcmdhbml6YXRpb25OYW1lIjoiRXZlbnQgTWFuYWdlbWVudCBDby4iLCJyb2xlIjoiZHB2OkRhdGFQcm9jZXNzb3IifV0sInB1cnBvc2UiOnsiZHB2UHVycG9zZSI6ImRwdjpBZ2VWZXJpZmljYXRpb24iLCJkZXNjcmlwdGlvbiI6IlRoaXMgbm90aWNlIGV4cGxhaW5zIGhvdyB5b3VyIHZlcmlmaWFibGUgY3JlZGVudGlhbCBkYXRhIHdpbGwgYmUgcHJvY2Vzc2VkIGZvciBhZ2UgdmVyaWZpY2F0aW9uIHB1cnBvc2VzLiJ9LCJsZWdhbEJhc2lzIjoiZHB2OkV4cGxpY2l0bHlFeHByZXNzZWRDb25zZW50IiwicGVyc29uYWxEYXRhIjpbeyJwZENhdGVnb3J5IjoicGQ6SWRlbnRpZnlpbmciLCJlbGVtZW50cyI6WyJmdWxsTmFtZSJdfSx7InBkQ2F0ZWdvcnkiOiJwZDpBZ2UiLCJlbGVtZW50cyI6WyJhZ2Vfb3Zlcl8xOCJdfV0sInByb2Nlc3NpbmciOnsib3BlcmF0aW9ucyI6WyJkcHY6Q29sbGVjdCIsImRwdjpBc3Nlc3MiXSwicmV0ZW50aW9uUGVyaW9kIjoiRHVyYXRpb24gb2YgY29uc2VudCAoUFQyNEgpIiwic3RvcmFnZUxvY2F0aW9uIjoiQVdTIn0sIndpdGhkcmF3YWwiOnsiYXZhaWxhYmxlIjp0cnVlLCJtZXRob2QiOiJSaWdodCB0byB3aXRoZHJhdyBjb25zZW50IGF0IGFueSB0aW1lIiwiZ2xvYmFsV2l0aGRyYXdhbEVuZHBvaW50IjoiaHR0cHM6Ly9kZXYtY29uc2VudC5zb3Zpby5pZC9hcGkvY29uc2VudC1yZWNlaXB0L3dpdGhkcmF3P3RyYW5zYWN0aW9uSWQ9NDI0NjVjYzItNmM4ZS00NDg0LTk0NTQtMDAxMWUzYjhlZDUwIn0sInByb29mIjp7InR5cGUiOiJKV1MiLCJhbGdvcml0aG0iOiJFZERTQSIsInNpZ25lZEJ5IjoiZGlkOmtleTp6Nk1rdFRVWER6Tldaa0VjdzdVNFljR1p1b3Uzc3NGWGtHSmF0cGkyNnN6THhUelIifX19.cgeREIEneq2uPEjLSpBIoKQEaDEIgt_7GiDPjbUc1AzQLjYHFj04EQv6ceOKZ_6q7fq6GLIRTEhKqoo05OdhDg"
}
```
**Response**
In response you will get the signed receipt with withdraw event status
```
{
  "consentReceiptJWS": "eyJhbGciOiJFUzI1NiIsInR5cCI6IkpXVCIsInNpZ25lZEJ5IjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwic2lnbmF0dXJlLXR5cGUiOiJyZWNlaXB0LWhhc2gifQ.eyJyZWNlaXB0Ijp7ImNvbnNlbnRSZWNvcmRJZCI6IjlkOWIwNTk5LWVmM2QtNDIxNy1iYTcwLTM5MWVkZTA5ODcxYyIsImNvbnRyb2xsZXIiOnsianVyaXNkaWN0aW9uIjoiSU4iLCJvcmdhbml6YXRpb25OYW1lIjoiU2VjdXJlIEFjY2VzcyBQdnQgTHRkIiwicm9sZSI6ImRwdjpEYXRhQ29udHJvbGxlciJ9LCJkYXRhU3ViamVjdCI6eyJpZGVudGlmaWVyIjoiZGlkOmtleTp6Nk1rdFRVWER6Tldaa0VjdzdVNFljR1p1b3Uzc3NGWGtHSmF0cGkyNnN6THhUelIifSwiZXZlbnQiOlt7ImVudGl0eV9pZCI6IjViNjYyODAzLTkzYzQtNDVkYy1hMTg3LWUzOTM5N2ZmZDhmNSIsImV2ZW50X3N0YXRlIjoiY29uc2VudCBnaXZlbiIsImV2ZW50X3RpbWUiOiIyMDI2LTA0LTAxVDA3OjAzOjEwLjgyMVoiLCJ2YWxpZGl0eV9kdXJhdGlvbiI6IlBUMjRIIn0seyJlbnRpdHlfaWQiOiI1YjY2MjgwMy05M2M0LTQ1ZGMtYTE4Ny1lMzkzOTdmZmQ4ZjUiLCJldmVudF9zdGF0ZSI6ImNvbnNlbnQgd2l0aGRyYXciLCJldmVudF90aW1lIjoiMjAyNi0wNC0wMVQwNzowNDowNS4wMTNaIiwidmFsaWRpdHlfZHVyYXRpb24iOiJQMEQifV0sImludGVncml0eSI6eyJrZXlJZCI6InFhLWhtYWMtMjAyNi1xMSIsIm1ldGhvZCI6IkhNQUMtU0hBMjU2IiwidmFsdWUiOiJjZDhmNzkxMmY5NjE4N2E1MDVjYzc3YThhNDk4NjY3NTY5YmY0OTg4NzA4MDhmMzhlMDA3OTgxMmFmMzk2NTA1In0sImlzc3VlZEF0IjoiMjAyNi0wNC0wMVQwNzowNDowNS41NzBaIiwicGVyc29uYWxEYXRhIjpbeyJlbGVtZW50cyI6WyJmdWxsTmFtZSJdLCJwZENhdGVnb3J5IjoicGQ6SWRlbnRpZnlpbmcifSx7ImVsZW1lbnRzIjpbImFnZV9vdmVyXzE4Il0sInBkQ2F0ZWdvcnkiOiJwZDpBZ2UifV0sInB1cnBvc2UiOnsiZGVzY3JpcHRpb24iOiJUaGlzIG5vdGljZSBleHBsYWlucyBob3cgeW91ciB2ZXJpZmlhYmxlIGNyZWRlbnRpYWwgZGF0YSB3aWxsIGJlIHByb2Nlc3NlZCBmb3IgYWdlIHZlcmlmaWNhdGlvbiBwdXJwb3Nlcy4iLCJkcHZQdXJwb3NlIjoiZHB2OkFnZVZlcmlmaWNhdGlvbiJ9LCJyZWNlaXB0SWQiOiJDUi0xNzc1MDI3MDQ1NTcwIiwidmFsaWRVbnRpbCI6IjIwMjYtMDQtMDJUMDc6MDQ6MDUuNTcwWiIsInZlcnNpb24iOiIxLjAifSwidGltZXN0YW1wIjoxNzc1MDI3MDQ1NTcwfQ.2KGvFFt751-eVcXPWCyuEv30MBmirbVTAH0RfPHGNCrCLSXZoVCUeHCG-IkWrrf_Ri_LMcr4cSM1-TPHg_UbyA"
}

```
---
## 8. Work in progress
The following items are currently under development and will be addressed in upcoming updates:

---

### Authentication for Data Processor
Currently, the flow is implemented without authentication.  
We plan to securely store Data Processor authentication details (e.g., using AWS Secrets Manager) and use them when making API calls within the flow.

---

### Alignment with ISO Standards
The current implementation is largely aligned with **[ISO/IEC TS 27560](https://www.iso.org/obp/ui/en/#iso:std:iso-iec:ts:27560:ed-1:v1:en)** standards.  
However, some modifications are still required. We plan to further refine and update the formats of the Consent Notice, Consent Record, and Consent Receipt.

---

### AWS Key Management for Consent Signing
Currently, the controller’s private key (Base64-encoded) is stored in environment variables and used for signing the Consent Receipt.  
We plan to enhance this by integrating AWS Key Management Service (KMS) for improved security and key management.

---

### Endpoint for Verifying Consent Receipt
An API endpoint will be introduced to verify Consent Receipts via the CMS.

---
