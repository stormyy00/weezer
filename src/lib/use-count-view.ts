import { useEffect } from "react";
import { recordEngagement } from "@/fn/stats";

/**
 * Count a view once per tab session, so reopening the same event or
 * refreshing the page doesn't inflate the numbers on /admin/statistics.
 */
export const useCountView = (
	kind: "event" | "organization",
	id: string | undefined,
) => {
	useEffect(() => {
		if (!id) return;
		const key = `viewed:${kind}:${id}`;
		try {
			if (sessionStorage.getItem(key)) return;
			sessionStorage.setItem(key, "1");
		} catch {
			// Storage blocked: count it anyway
		}
		recordEngagement({ data: { kind, id, action: "viewed" } }).catch(() => {
			// Counting must never get in a visitor's way
		});
	}, [kind, id]);
};
