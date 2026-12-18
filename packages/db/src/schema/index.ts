// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 AYANWORKS

import { pgSchema, text, timestamp, uuid, jsonb } from "drizzle-orm/pg-core";

export const auth = pgSchema(
  process.env.DATABASE_SCHEMA || "consent_management",
);

export const consentNotices = auth.table("consent_notices", {
  id: uuid("id").primaryKey().unique().notNull().defaultRandom(),
  notice_code: text("notice_code").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  language: text("language").notNull(),
  purposes: text("purposes").notNull(),
  validity_duration: text("validity_duration").notNull(),
  privacy_notice: text("privacy_notice").notNull(),
  version: text("version").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
  organization_id: uuid("organization_id").notNull(),
  processing_data: text("processing_data").notNull(),
  data_controller: jsonb("data_controller").notNull(),
  data_processors: jsonb("data_processors").array().notNull(),
  pii_information: text("pii_information").array().notNull(),
  privacy_rights: text("privacy_rights").notNull(),
  processing_rules: jsonb("processing_rules").notNull().default({})
});

export const consentReceipts = auth.table("consent_receipts", {
  id: uuid("id").primaryKey().unique().notNull().defaultRandom(),
  notice_id: uuid("notice_id")
    .notNull()
    .references(() => consentNotices.id, { onDelete: "cascade" }),
  consent_id: text("consent_id").notNull(),
  consentRecordJWT: text("consentRecordJWT").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
  status: text("status").notNull(),
});

export const consentRecords = auth.table("consent_records", {
  id: text("id").primaryKey().unique().notNull(),
  transactionId: text("transaction_id").unique().notNull(),
  noticeId: text("noticeId").notNull(),
  record: jsonb("record").notNull(),
  status: text("status").notNull(),
  createdBy: uuid("createdBy").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});
