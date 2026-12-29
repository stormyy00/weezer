import { relations } from "drizzle-orm";
import {
	doublePrecision,
	index,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { organizations } from "./organizations";

export const events = pgTable(
	"events",
	{
		id: uuid("id").primaryKey().defaultRandom(),

		// Event Data
		title: text("title"),
		startAt: timestamp("start_at", { withTimezone: true }),
		endAt: timestamp("end_at", { withTimezone: true }),
		location: text("location"),
		// Geocoding (scraper feature/geocoding-map, weezer feature/map-events). Already in Neon.
		latitude: doublePrecision("latitude"),
		longitude: doublePrecision("longitude"),
		locationType: text("location_type"), // "on_campus" | "off_campus" | "virtual"
		description: text("description"),

		// Source Tracking
		organization: jsonb("organization").notNull().default("[]"), // Array of handles
		organizationId: jsonb("organization_id").default("[]"),
		postUrl: text("post_url").notNull(), // Instagram post URL
		imageUrls: jsonb("image_urls").notNull().default("[]"), // Flyer images
		sources: jsonb("sources").notNull().default("[]"), // Source post IDs

		shared: integer("shared").notNull().default(0), // Number of times event has been shared
		viewed: integer("viewed").notNull().default(0), // Number of times event has been viewed

		// LLM Extraction Metadata
		confidence: jsonb("confidence").notNull().default("{}"), // {"title": 0.9, "start_at": 0.85, "location": 0.7}
		evidence: jsonb("evidence").notNull().default("{}"), // Raw extraction data for debugging

		// Metadata
		createdAt: timestamp("created_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
		updatedAt: timestamp("updated_at", { withTimezone: true })
			.notNull()
			.defaultNow(),
	},
	(t) => [
		// Every public list, count and archive query ranges or sorts on start_at
		index("events_start_at_idx").on(t.startAt),
		// Events for one organization (organization_id @> '["..."]')
		index("events_organization_id_idx").using(
			"gin",
			t.organizationId.op("jsonb_path_ops"),
		),
	],
);

export const eventsRelations = relations(events, ({ one }) => ({
	organization: one(organizations, {
		fields: [events.organizationId],
		references: [organizations.id],
	}),
}));

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;
