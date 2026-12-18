import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ENV = {
	PRICE_ID_MEMBERSHIP_MONTHLY: "price_eur_m",
	PRICE_ID_MEMBERSHIP_YEARLY: "price_eur_y",
	PRICE_ID_MEMBERSHIP_MONTHLY_GBP: "price_gbp_m",
	PRICE_ID_MEMBERSHIP_YEARLY_GBP: "price_gbp_y",
};

async function load(env: Record<string, string> = ENV) {
	vi.resetModules();
	for (const key of Object.keys(ENV)) vi.stubEnv(key, undefined as unknown as string);
	for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
	const plans = await import("../plans");
	const ids = await import("../provider-price-ids");
	return { ...plans, ...ids };
}

afterEach(() => vi.unstubAllEnvs());

describe("membership price lookup", () => {
	let m: Awaited<ReturnType<typeof load>>;
	beforeEach(async () => {
		m = await load();
	});

	it.each([
		["month", "EUR", 19.99, "price_eur_m"],
		["year", "EUR", 199, "price_eur_y"],
		["month", "GBP", 16.99, "price_gbp_m"],
		["year", "GBP", 169, "price_gbp_y"],
	] as const)("%s %s resolves to the matching price", (interval, currency, amount, id) => {
		const sel = { type: "subscription", interval, currency } as const;
		expect(m.findPriceByPlanId("membership", sel)).toMatchObject({ amount, currency });
		expect(m.getProviderPriceIdByPlanId("membership", sel)).toBe(id);
	});

	it("maps a provider price id back to its own currency, not the first of that interval", () => {
		expect(m.getPlanPriceByProviderPriceId("price_gbp_m")?.price).toMatchObject({
			currency: "GBP",
			interval: "month",
			amount: 16.99,
		});
		expect(m.getPlanPriceByProviderPriceId("price_gbp_y")?.price).toMatchObject({
			currency: "GBP",
			interval: "year",
		});
		expect(m.getPlanPriceByProviderPriceId("price_eur_y")?.price.currency).toBe("EUR");
		expect(m.getPlanIdByProviderPriceId("price_gbp_m")).toBe("membership");
		expect(m.getPlanPriceByProviderPriceId("price_unknown")).toBeNull();
	});
});

describe("unset price ids", () => {
	it("are null, and never match another entry or an empty id", async () => {
		const m = await load({ PRICE_ID_MEMBERSHIP_MONTHLY: "price_eur_m" });
		expect(
			m.getProviderPriceIdByPlanId("membership", {
				type: "subscription",
				interval: "month",
				currency: "GBP",
			}),
		).toBeNull();
		expect(m.getPlanPriceByProviderPriceId("")).toBeNull();
		expect(m.getPlanPriceByProviderPriceId("undefined")).toBeNull();
		expect(m.getPlanPriceByProviderPriceId("price_eur_m")?.price.currency).toBe("EUR");
	});
});
