import { pgSchema, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const auth = pgSchema(process.env.DATABASE_SCHEMA || "consent_management");

export const consentNotices = auth.table("consent_notices", {
    id: uuid("id").primaryKey().unique().notNull().defaultRandom(),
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
    data_processors: text("data_processors").notNull(),
    user_data: text("user_data").notNull(),
});