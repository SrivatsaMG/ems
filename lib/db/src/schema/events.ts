import { pgTable, text, uuid, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const eventsTable = pgTable("events", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  is_active: boolean("is_active").notNull().default(false),
  max_votes_per_citizen: integer("max_votes_per_citizen").notNull().default(1),
});

export const insertEventSchema = createInsertSchema(eventsTable).omit({ id: true });
export type InsertEvent = z.infer<typeof insertEventSchema>;
export type VotingEvent = typeof eventsTable.$inferSelect;
