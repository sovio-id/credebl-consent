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
  duration: text("duration").notNull(),
  policy_url: text("policy_url").notNull(),
  version: text("version").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
  organization_id: uuid("organization_id").notNull(),
  processing_data: text("processing_data").notNull(),
  data_processors: text("data_processors").array().notNull(),
  user_data: text("user_data").array().notNull(),
  rights_of_the_data_principal: text("rights_of_the_data_principal").notNull()
});

export const consentReceipts = auth.table("consent_receipts", {
  id: uuid("id").primaryKey().unique().notNull().defaultRandom(),
  notice_id: uuid("notice_id")
    .notNull()
    .references(() => consentNotices.id, { onDelete: "cascade" }),
  consent_id: text("consent_id").notNull(),
  jws_payload: text("jws_payload").notNull(),
  issued_at: timestamp("issued_at").notNull(),
  delivered_at: timestamp("delivered_at").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
  status: text("status").notNull(),
});

export const consentRecords = auth.table("consent_records", {
  id: text("id").primaryKey().unique().notNull(),
  transactionId: text("transaction_id").notNull(),
  noticeId: text("noticeId").notNull(),
  record: jsonb("record").notNull(),
  status: text("status").notNull(),
  createdBy: uuid("createdBy").notNull(),
  created_at: timestamp("created_at").notNull().defaultNow(),
  updated_at: timestamp("updated_at").notNull().defaultNow(),
});
