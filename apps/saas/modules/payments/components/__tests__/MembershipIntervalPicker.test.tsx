import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { prices } = vi.hoisted(() => ({
	prices: [] as { type: string; interval: string; amount: number; currency: string }[],
}));

vi.mock("@repo/payments/config", () => ({
	config: { plans: { membership: { prices } } },
}));
vi.mock("next-intl", () => ({
	useTranslations: () => (key: string, values?: { amount: string }) =>
		values ? `${key}:${values.amount}` : key,
	useFormatter: () => ({ number: (n: number) => `#${n}` }),
}));

import { MembershipIntervalPicker } from "../MembershipIntervalPicker";

const render = (currency: "EUR" | "GBP" = "EUR") =>
	renderToStaticMarkup(
		<MembershipIntervalPicker
			value="year"
			onChange={() => {}}
			currency={currency}
			onCurrencyChange={() => {}}
		/>,
	);

const PRICES = [
	{ type: "subscription", interval: "month", amount: 19.99, currency: "EUR" },
	{ type: "subscription", interval: "year", amount: 199, currency: "EUR" },
	{ type: "subscription", interval: "month", amount: 16.99, currency: "GBP" },
	{ type: "subscription", interval: "year", amount: 169, currency: "GBP" },
];

describe("MembershipIntervalPicker", () => {
	it("shows both prices and the yearly saving", () => {
		prices.splice(0, prices.length, ...PRICES);
		const html = render();
		expect(html).toContain("perMonth:#19.99");
		expect(html).toContain("perYear:#199");
		expect(html).toContain("save:#40");
		expect(html).toMatch(/checked=""[^>]*value="year"|value="year"[^>]*checked=""/);
	});

	it("shows the pound prices and a rounded-down saving for GBP", () => {
		prices.splice(0, prices.length, ...PRICES);
		const html = render("GBP");
		expect(html).toContain("perMonth:#16.99");
		expect(html).toContain("perYear:#169");
		expect(html).toContain("save:#34");
	});

	it("renders nothing without a yearly price", () => {
		prices.splice(0, prices.length, PRICES[0]);
		expect(render()).toBe("");
	});
});
