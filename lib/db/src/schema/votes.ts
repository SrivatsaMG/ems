import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { eventsTable } from "./events";
import { candidatesTable } from "./candidates";

export const votesTable = pgTable(
  "votes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    citizen_id: text("citizen_id").notNull(),
    event_id: uuid("event_id").notNull().references(() => eventsTable.id, { onDelete: "cascade" }),
    candidate_id: uuid("candidate_id").notNull().references(() => candidatesTable.id, { onDelete: "cascade" }),
  }
);

export const insertVoteSchema = createInsertSchema(votesTable).omit({ id: true });
export type InsertVote = z.infer<typeof insertVoteSchema>;
export type Vote = typeof votesTable.$inferSelect;
