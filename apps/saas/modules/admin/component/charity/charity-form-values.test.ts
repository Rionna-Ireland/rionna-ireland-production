import { describe, expect, it } from "vitest";

import {
	charityFormSchema,
	formatEuro,
	toCharityFormValues,
	toCharityPayload,
} from "./charity-form-values";

const CONFIG = {
	id: "c1",
	charityName: "IIJ",
	description: "d",
	logoUrl: null,
	websiteUrl: "https://iij.ie",
	percentage: "5" as unknown as number,
	startDate: new Date("2026-03-01T00:00:00.000Z"),
	goalCents: 3_600_000,
	manualOverrideCents: null,
	pollId: "p1",
};
const PARTNER = { name: "IIJ", description: "d", url: "", logoUrl: "", active: true };
const BASE = {
	charities: [PARTNER],
	percentage: 5,
	startDate: "2026-03-01",
	goalEuro: "",
	overrideEuro: "",
	pollId: "",
};

describe("toCharityFormValues", () => {
	it("maps cents to euro strings, dates to yyyy-mm-dd, nulls to empty", () => {
		expect(toCharityFormValues(CONFIG)).toEqual({
			charities: [
				{
					id: undefined,
					name: "IIJ",
					description: "d",
					url: "https://iij.ie",
					logoUrl: "",
					active: true,
				},
			],
			percentage: 5,
			startDate: "2026-03-01",
			goalEuro: "36000",
			overrideEuro: "",
			pollId: "p1",
		});
	});
	it("uses the partner rows when present, in order", () => {
		const v = toCharityFormValues({
			...CONFIG,
			charities: [
				{ id: "a", name: "A", description: null, url: null, logoUrl: null, active: false },
				{
					id: "b",
					name: "B",
					description: "x",
					url: "https://b.ie",
					logoUrl: null,
					active: true,
				},
			],
		});
		expect(v.charities.map((c) => [c.id, c.active])).toEqual([
			["a", false],
			["b", true],
		]);
	});
});

describe("toCharityPayload", () => {
	it("maps euro strings to integer cents and blanks to null", () => {
		expect(toCharityPayload({ ...BASE, percentage: 2.5, goalEuro: "36000.50" })).toEqual({
			charities: [{ name: "IIJ", description: "d", url: null, logoUrl: null, active: true }],
			percentage: 2.5,
			startDate: "2026-03-01T00:00:00.000Z",
			goalCents: 3_600_050,
			manualOverrideCents: null,
			pollId: null,
		});
	});
	it("keeps ids of existing partners and treats an override of 0 as real", () => {
		const p = toCharityPayload({
			...BASE,
			overrideEuro: "0",
			charities: [{ ...PARTNER, id: "x" }],
		});
		expect(p.manualOverrideCents).toBe(0);
		expect(p.charities[0].id).toBe("x");
	});
});

describe("charityFormSchema", () => {
	it("rejects a partner url missing its scheme or not http(s)", () => {
		expect(
			charityFormSchema.safeParse({ ...BASE, charities: [{ ...PARTNER, url: "iij.ie" }] })
				.success,
		).toBe(false);
		expect(
			charityFormSchema.safeParse({
				...BASE,
				charities: [{ ...PARTNER, url: "javascript:alert(1)" }],
			}).success,
		).toBe(false);
	});
	it("accepts an empty or full url", () => {
		expect(charityFormSchema.safeParse(BASE).success).toBe(true);
		expect(
			charityFormSchema.safeParse({
				...BASE,
				charities: [{ ...PARTNER, url: "https://iij.ie" }],
			}).success,
		).toBe(true);
	});
	it("requires at least one active partner", () => {
		expect(
			charityFormSchema.safeParse({ ...BASE, charities: [{ ...PARTNER, active: false }] })
				.success,
		).toBe(false);
	});
	it("rejects a percentage with more than 2 decimal places or outside 0-100", () => {
		expect(charityFormSchema.safeParse({ ...BASE, percentage: 5.001 }).success).toBe(false);
		expect(charityFormSchema.safeParse({ ...BASE, percentage: 100.01 }).success).toBe(false);
	});
});

describe("formatEuro", () => {
	it("formats cents as a euro amount with thousands separators", () => {
		expect(formatEuro(2_450_000)).toBe("€24,500.00");
		expect(formatEuro(0)).toBe("€0.00");
	});
});
