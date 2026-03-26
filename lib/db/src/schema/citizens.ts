import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const citizensTable = pgTable("citizens", {
  id: uuid("id").defaultRandom().primaryKey(),
  citizen_id: text("citizen_id").notNull().unique(),
  name: text("name").notNull(),
});

export const insertCitizenSchema = createInsertSchema(citizensTable).omit({ id: true });
export type InsertCitizen = z.infer<typeof insertCitizenSchema>;
export type Citizen = typeof citizensTable.$inferSelect;
