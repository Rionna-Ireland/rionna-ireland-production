import { describe, expect, it } from "vitest";

import { currencyForCountry, parseCurrency, resolveCurrency } from "../currency";

describe("currencyForCountry", () => {
	it("gives pounds for GB, in any case", () => {
		expect(currencyForCountry("GB")).toBe("GBP");
		expect(currencyForCountry("gb")).toBe("GBP");
	});
	it("gives euro for Ireland, other countries and a missing header", () => {
		expect(currencyForCountry("IE")).toBe("EUR");
		expect(currencyForCountry("US")).toBe("EUR");
		expect(currencyForCountry("")).toBe("EUR");
		expect(currencyForCountry(null)).toBe("EUR");
		expect(currencyForCountry(undefined)).toBe("EUR");
	});
});

describe("parseCurrency", () => {
	it("accepts EUR and GBP only", () => {
		expect(parseCurrency("gbp")).toBe("GBP");
		expect(parseCurrency("EUR")).toBe("EUR");
		expect(parseCurrency("USD")).toBeUndefined();
		expect(parseCurrency(null)).toBeUndefined();
	});
});

describe("resolveCurrency", () => {
	it("prefers the explicit choice over the country", () => {
		expect(resolveCurrency("EUR", "GB")).toBe("EUR");
		expect(resolveCurrency("GBP", "IE")).toBe("GBP");
	});
	it("ignores a bad choice and falls back to the country, then EUR", () => {
		expect(resolveCurrency("nope", "GB")).toBe("GBP");
		expect(resolveCurrency(undefined, undefined)).toBe("EUR");
	});
});
