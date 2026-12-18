import { describe, expect, it } from "vitest";

import { membershipFormatOptions, yearlySaving } from "./format-membership-price";

const fmt = (n: number, c: string) =>
	new Intl.NumberFormat("en-IE", membershipFormatOptions(n, c)).format(n);

describe("membershipFormatOptions", () => {
	it("shows cents only when there are some", () => {
		expect(fmt(19.99, "EUR")).toBe("€19.99");
		expect(fmt(16.99, "GBP")).toBe("£16.99");
		expect(fmt(199, "EUR")).toBe("€199");
		expect(fmt(169, "GBP")).toBe("£169");
	});
});

describe("yearlySaving", () => {
	it("rounds down: 40.88 is 40 and 34.88 is 34", () => {
		expect(yearlySaving(19.99, 199)).toBe(40);
		expect(yearlySaving(16.99, 169)).toBe(34);
	});
	it("keeps exact whole savings despite float noise", () => {
		expect(yearlySaving(10, 100)).toBe(20);
		expect(yearlySaving(16.5, 98)).toBe(100);
	});
	it("is 0 when yearly costs as much or more", () => {
		expect(yearlySaving(10, 120)).toBe(0);
		expect(yearlySaving(10, 130)).toBe(0);
	});
});
