import type { MembershipCurrency } from "@repo/utils";
import { orpcClient } from "@shared/lib/orpc-client";

/** Creates the membership Stripe Checkout session and returns its URL. Throws on any API error. */
export async function startMembershipCheckout(
	organizationId: string,
	interval: "month" | "year" = "month",
	currency: MembershipCurrency = "EUR",
): Promise<string> {
	const { checkoutLink } = await orpcClient.payments.createCheckoutLink({
		planId: "membership",
		type: "subscription",
		interval,
		currency,
		organizationId,
		redirectUrl: `${window.location.origin}/checkout-return?organizationId=${organizationId}`,
	});
	return checkoutLink;
}
