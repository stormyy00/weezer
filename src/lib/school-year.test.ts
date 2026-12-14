import { describe, expect, it } from "vitest";
import {
	formatSchoolYear,
	getSchoolYearBounds,
	getSchoolYearStartYear,
} from "./school-year";

const d = (iso: string) => new Date(iso);

describe("getSchoolYearStartYear", () => {
	it("puts fall events in the year that starts that fall", () => {
		expect(getSchoolYearStartYear(d("2026-09-01T00:00:00Z"))).toBe(2026);
		expect(getSchoolYearStartYear(d("2026-12-07T12:00:00Z"))).toBe(2026);
	});

	it("puts winter, spring and summer events in the prior start year", () => {
		expect(getSchoolYearStartYear(d("2027-01-15T00:00:00Z"))).toBe(2026);
		expect(getSchoolYearStartYear(d("2027-06-10T00:00:00Z"))).toBe(2026);
		expect(getSchoolYearStartYear(d("2026-08-31T23:59:59Z"))).toBe(2025);
	});
});

describe("getSchoolYearBounds", () => {
	it("spans Sept 1 to the next Sept 1", () => {
		const { start, end } = getSchoolYearBounds(2025);
		expect(start.toISOString()).toBe("2025-09-01T00:00:00.000Z");
		expect(end.toISOString()).toBe("2026-09-01T00:00:00.000Z");
	});
});

describe("formatSchoolYear", () => {
	it("formats as a range", () => {
		expect(formatSchoolYear(2025)).toBe("2025-2026");
	});
});
