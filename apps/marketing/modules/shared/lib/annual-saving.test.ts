import { describe, expect, it } from "vitest";

import { annualSaving } from "./annual-saving";

describe("annualSaving", () => {
	it("is twelve months minus the yearly price", () => {
		expect(annualSaving("€49", "€450")).toBe("€138");
	});
	it("is null when yearly costs as much or more", () => {
		expect(annualSaving("€45", "€540")).toBeNull();
	});
	it("is null for text it can't price", () => {
		expect(annualSaving("Free", "€450")).toBeNull();
	});
});
