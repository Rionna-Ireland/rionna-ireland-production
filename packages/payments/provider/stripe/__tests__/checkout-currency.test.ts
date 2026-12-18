import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock("stripe", () => {
	class StripeInvalidRequestError extends Error {
		constructor(raw: { message: string }) {
			super(raw.message);
		}
	}
	class StripeMock {
		static errors = { StripeInvalidRequestError };
		checkout = { sessions: { create: mockCreate } };
	}
	return { default: StripeMock };
});
vi.mock("@repo/logs", () => ({ logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
vi.mock("@repo/database", () => ({ db: {} }));
vi.mock("../../../lib/circle-provisioning", () => ({}));
vi.mock("../../../lib/send-welcome-email", () => ({ sendWelcomeEmail: vi.fn() }));

import Stripe from "stripe";

import { createCheckoutLink } from "../index";

const opts = {
	type: "subscription" as const,
	priceId: "price_gbp_m",
	email: "a@example.com",
	customerId: "cus_eur",
};

beforeEach(() => {
	mockCreate.mockReset();
	process.env.STRIPE_SECRET_KEY = "sk_test_x";
});

describe("createCheckoutLink (Stripe)", () => {
	it("reuses the existing customer", async () => {
		mockCreate.mockResolvedValue({ url: "https://stripe/1" });
		await expect(createCheckoutLink(opts)).resolves.toBe("https://stripe/1");
		expect(mockCreate).toHaveBeenCalledTimes(1);
		expect(mockCreate.mock.calls[0][0]).toMatchObject({ customer: "cus_eur" });
	});

	it("retries with a new customer when Stripe refuses a currency change", async () => {
		mockCreate
			.mockRejectedValueOnce(
				new Stripe.errors.StripeInvalidRequestError({
					type: "invalid_request_error",
					message: "You cannot combine currencies on a single customer.",
				}),
			)
			.mockResolvedValueOnce({ url: "https://stripe/2" });
		await expect(createCheckoutLink(opts)).resolves.toBe("https://stripe/2");
		expect(mockCreate.mock.calls[1][0]).toMatchObject({ customer_email: "a@example.com" });
		expect(mockCreate.mock.calls[1][0]).not.toHaveProperty("customer");
	});

	it("rethrows other Stripe errors", async () => {
		mockCreate.mockRejectedValue(
			new Stripe.errors.StripeInvalidRequestError({
				type: "invalid_request_error",
				message: "No such price",
			}),
		);
		await expect(createCheckoutLink(opts)).rejects.toThrow("No such price");
	});
});
