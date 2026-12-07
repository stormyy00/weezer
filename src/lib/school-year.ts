/**
 * School-year helpers.
 *
 * A UCR school year runs from Sept 1 through Aug 31 (fall quarter starts in
 * late September, so Sept 1 keeps Welcome Week with the new year and summer
 * with the year that just ended). A school year is identified by the calendar
 * year it starts in: 2026 means "2026-2027".
 *
 * Dates here use the same "fake UTC" convention as the events table: Pacific
 * wall-clock times stored with a UTC marker, so read them with getUTC*.
 */

/** 0-indexed month the school year starts in (8 = September). */
export const SCHOOL_YEAR_START_MONTH = 8;

/** Start year of the school year that contains `date` (fake-UTC). */
export function getSchoolYearStartYear(date: Date): number {
	const year = date.getUTCFullYear();
	return date.getUTCMonth() >= SCHOOL_YEAR_START_MONTH ? year : year - 1;
}

/** [start, end) bounds of the school year starting in `startYear`. */
export function getSchoolYearBounds(startYear: number): {
	start: Date;
	end: Date;
} {
	return {
		start: new Date(Date.UTC(startYear, SCHOOL_YEAR_START_MONTH, 1)),
		end: new Date(Date.UTC(startYear + 1, SCHOOL_YEAR_START_MONTH, 1)),
	};
}

/** "2025-2026" style label. */
export function formatSchoolYear(startYear: number): string {
	return `${startYear}-${startYear + 1}`;
}
