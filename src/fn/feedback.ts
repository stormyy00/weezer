import { createServerFn } from "@tanstack/react-start";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { feedback } from "@/db/schemas";
import { authenticate } from "@/middleware/auth";

export const FEEDBACK_CATEGORIES = [
	"Organization Contact",
	"Bug Report",
	"Feature Request",
	"General Feedback",
] as const;

export const FEEDBACK_STATUSES = [
	"pending",
	"in_progress",
	"resolved",
	"archived",
] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

// Zod validation schema
const submitFeedbackSchema = z
	.object({
		userId: z.string().nullable(),
		name: z.string().min(1, "Name is required"),
		email: z.string().email("Invalid email").optional().or(z.literal("")),
		isAnonymous: z.boolean(),
		category: z.enum(FEEDBACK_CATEGORIES, {
			message: "Please select a category",
		}),
		organizationName: z.string().optional().or(z.literal("")),
		message: z
			.string()
			.min(10, "Message must be at least 10 characters")
			.max(2000, "Message must be less than 2000 characters"),
	})
	.refine(
		(data) => {
			// If category is "Organization Contact", organizationName is required
			if (data.category === "Organization Contact") {
				return (
					!!data.organizationName && data.organizationName.trim().length > 0
				);
			}
			return true;
		},
		{
			message: "Organization name is required when contacting an organization",
			path: ["organizationName"],
		},
	);

export type SubmitFeedbackInput = z.infer<typeof submitFeedbackSchema>;

export const submitFeedback = createServerFn({ method: "POST" })
	.inputValidator(submitFeedbackSchema)
	.handler(
		async ({
			data,
		}): Promise<{ success: boolean; message: string; id?: string }> => {
			try {
				const [result] = await db
					.insert(feedback)
					.values({
						userId: data.userId,
						name: data.isAnonymous ? "Anonymous" : data.name,
						email: data.email || null,
						isAnonymous: data.isAnonymous,
						category: data.category,
						organizationName: data.organizationName || null,
						message: data.message,
						status: "pending",
					})
					.returning({ id: feedback.id });

				return {
					success: true,
					message: "Thank you for your feedback! We'll review it shortly.",
					id: result.id,
				};
			} catch (error) {
				console.error("Failed to submit feedback:", error);
				return {
					success: false,
					message: "Failed to submit feedback. Please try again.",
				};
			}
		},
	);

// ============================================
// Admin: /admin/messages
// ============================================

export type FeedbackMessage = {
	id: string;
	name: string;
	email: string | null;
	isAnonymous: boolean;
	category: string;
	organizationName: string | null;
	message: string;
	status: FeedbackStatus;
	createdAt: string;
};

const messageColumns = {
	id: feedback.id,
	name: feedback.name,
	email: feedback.email,
	isAnonymous: feedback.isAnonymous,
	category: feedback.category,
	organizationName: feedback.organizationName,
	message: feedback.message,
	status: feedback.status,
	createdAt: feedback.createdAt,
};

const toMessage = (
	row: Omit<FeedbackMessage, "status" | "createdAt"> & {
		status: string;
		createdAt: Date;
	},
): FeedbackMessage => ({
	...row,
	status: row.status as FeedbackStatus,
	createdAt: row.createdAt.toISOString(),
});

const PAGE_SIZE = 50;

export type FeedbackPage = {
	messages: FeedbackMessage[];
	/** Pass back as `offset` for the next page; null on the last one. */
	nextOffset: number | null;
};

/** Newest first, 50 at a time. "open" means pending or in progress. */
export const getFeedback = createServerFn()
	.middleware([authenticate])
	.inputValidator(
		z.object({
			status: z.enum(["all", "open", ...FEEDBACK_STATUSES]),
			category: z.enum(["all", ...FEEDBACK_CATEGORIES]),
			offset: z.number().int().min(0).default(0),
		}),
	)
	.handler(
		async ({ data: { status, category, offset } }): Promise<FeedbackPage> => {
			const rows = await db
				.select(messageColumns)
				.from(feedback)
				.where(
					and(
						status === "all"
							? undefined
							: status === "open"
								? inArray(feedback.status, ["pending", "in_progress"])
								: eq(feedback.status, status),
						category === "all" ? undefined : eq(feedback.category, category),
					),
				)
				.orderBy(desc(feedback.createdAt), desc(feedback.id))
				.limit(PAGE_SIZE + 1)
				.offset(offset);
			return {
				messages: rows.slice(0, PAGE_SIZE).map(toMessage),
				nextOffset: rows.length > PAGE_SIZE ? offset + PAGE_SIZE : null,
			};
		},
	);

/** One message, for links straight to it. */
export const getFeedbackById = createServerFn()
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.uuid() }))
	.handler(async ({ data }): Promise<FeedbackMessage | null> => {
		const [row] = await db
			.select(messageColumns)
			.from(feedback)
			.where(eq(feedback.id, data.id));
		return row ? toMessage(row) : null;
	});

export type FeedbackCounts = Record<FeedbackStatus, number>;

export const getFeedbackCounts = createServerFn()
	.middleware([authenticate])
	.handler(async (): Promise<FeedbackCounts> => {
		const rows = await db
			.select({ status: feedback.status, count: count() })
			.from(feedback)
			.groupBy(feedback.status);
		const counts: FeedbackCounts = {
			pending: 0,
			in_progress: 0,
			resolved: 0,
			archived: 0,
		};
		for (const r of rows) {
			if (r.status in counts) counts[r.status as FeedbackStatus] = r.count;
		}
		return counts;
	});

export const setFeedbackStatus = createServerFn({ method: "POST" })
	.middleware([authenticate])
	.inputValidator(z.object({ id: z.uuid(), status: z.enum(FEEDBACK_STATUSES) }))
	.handler(async ({ data }): Promise<FeedbackMessage | null> => {
		const [row] = await db
			.update(feedback)
			.set({ status: data.status, updatedAt: sql`now()` })
			.where(eq(feedback.id, data.id))
			.returning(messageColumns);
		return row ? toMessage(row) : null;
	});
