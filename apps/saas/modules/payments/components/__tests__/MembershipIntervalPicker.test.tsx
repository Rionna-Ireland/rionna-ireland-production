import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { prices } = vi.hoisted(() => ({
	prices: [] as { type: string; interval: string; amount: number }[],
}));

vi.mock("@repo/payments/config", () => ({
	config: { plans: { membership: { prices } } },
}));
vi.mock("next-intl", () => ({
	useTranslations: () => (key: string, values?: { amount: number }) =>
		values ? `${key}:${values.amount}` : key,
}));

import { MembershipIntervalPicker } from "../MembershipIntervalPicker";

const render = () =>
	renderToStaticMarkup(<MembershipIntervalPicker value="year" onChange={() => {}} />);

describe("MembershipIntervalPicker", () => {
	it("shows both prices and the yearly saving", () => {
		prices.splice(
			0,
			prices.length,
			{ type: "subscription", interval: "month", amount: 49 },
			{ type: "subscription", interval: "year", amount: 450 },
		);
		const html = render();
		expect(html).toContain("perMonth:49");
		expect(html).toContain("perYear:450");
		expect(html).toContain("save:138");
		expect(html).toMatch(/checked=""[^>]*value="year"|value="year"[^>]*checked=""/);
	});

	it("renders nothing without a yearly price", () => {
		prices.splice(0, prices.length, { type: "subscription", interval: "month", amount: 49 });
		expect(render()).toBe("");
	});
});
