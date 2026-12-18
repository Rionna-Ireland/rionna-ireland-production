import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createCheckoutLink } = vi.hoisted(() => ({ createCheckoutLink: vi.fn() }));

vi.mock("@shared/lib/orpc-client", () => ({
	orpcClient: { payments: { createCheckoutLink } },
}));

import { startMembershipCheckout } from "./start-membership-checkout";

describe("startMembershipCheckout", () => {
	beforeEach(() => {
		vi.stubGlobal("window", { location: { origin: "https://app.test" } });
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		createCheckoutLink.mockReset();
	});

	it("creates the membership checkout and returns the Stripe URL", async () => {
		createCheckoutLink.mockResolvedValue({ checkoutLink: "https://stripe.test/c" });

		await expect(startMembershipCheckout("org_1")).resolves.toBe("https://stripe.test/c");
		expect(createCheckoutLink).toHaveBeenCalledWith({
			planId: "membership",
			type: "subscription",
			interval: "month",
			currency: "EUR",
			organizationId: "org_1",
			redirectUrl: "https://app.test/checkout-return?organizationId=org_1",
		});
	});

	it("passes the chosen interval", async () => {
		createCheckoutLink.mockResolvedValue({ checkoutLink: "https://stripe.test/y" });

		await startMembershipCheckout("org_1", "year");
		expect(createCheckoutLink).toHaveBeenCalledWith(
			expect.objectContaining({ interval: "year" }),
		);
	});

	it("passes the chosen currency", async () => {
		createCheckoutLink.mockResolvedValue({ checkoutLink: "https://stripe.test/g" });

		await startMembershipCheckout("org_1", "month", "GBP");
		expect(createCheckoutLink).toHaveBeenCalledWith(
			expect.objectContaining({ currency: "GBP" }),
		);
	});

	it("rejects when the API rejects", async () => {
		createCheckoutLink.mockRejectedValue(new Error("CONFLICT"));
		await expect(startMembershipCheckout("org_1")).rejects.toThrow("CONFLICT");
	});
});
