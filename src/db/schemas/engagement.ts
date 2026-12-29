import {
	date,
	integer,
	pgTable,
	primaryKey,
	text,
	uuid,
} from "drizzle-orm/pg-core";

/**
 * Views and shares per event or organization per day (Pacific time).
 *
 * The `viewed`/`shared` columns on events and organizations only keep all-time
 * totals. This table adds the "when", for the charts on /admin/statistics. One
 * row per thing per day keeps it small: it's a counter, not a log of visits.
 */
export const engagementDaily = pgTable(
	"engagement_daily",
	{
		day: date("day", { mode: "string" }).notNull(),
		kind: text("kind").notNull(), // "event" | "organization"
		entityId: uuid("entity_id").notNull(),
		viewed: integer("viewed").notNull().default(0),
		shared: integer("shared").notNull().default(0),
	},
	(t) => [primaryKey({ columns: [t.day, t.kind, t.entityId] })],
);

export type EngagementDaily = typeof engagementDaily.$inferSelect;
