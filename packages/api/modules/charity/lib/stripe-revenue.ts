import { getStripeClient } from "@repo/payments";

/**
 * The invoice fields the sum depends on (keeps tests free of the full Stripe type).
 * Stripe v22 (apiVersion "2026-03-25.dahlia") moved the subscription link off the
 * invoice's top level: it now lives at `parent.subscription_details.subscription`
 * when `parent.type === "subscription_details"`. A one-off charge has `parent: null`
 * (or a parent whose type isn't `subscription_details`).
 */
export interface InvoiceLike {
	amount_paid: number;
	currency: string;
	status: string | null;
	parent?: {
		type?: string;
		subscription_details?: {
			subscription?: string | { id: string } | null;
		} | null;
	} | null;
}

/**
 * Gross collected subscription revenue: `amount_paid` on paid invoices that belong
 * to a subscription. Refunds and Stripe fees are ignored by decision (S12-01 #2);
 * the admin override exists for the cases where that's wrong.
 *
 * shortcut: counts euro invoices only, so pence are never added as cents; convert GBP once S18-07 sets a rate.
 */
export function sumPaidSubscriptionInvoices(invoices: InvoiceLike[]): number {
	let total = 0;
	for (const invoice of invoices) {
		if (invoice.status !== "paid" || !invoice.parent?.subscription_details?.subscription)
			continue;
		if (invoice.currency.toLowerCase() !== "eur") continue;
		total += invoice.amount_paid;
	}
	return total;
}

const PAGE_SIZE = 100;

/** Walks every paid invoice created on/after `since`. Single Stripe account = single club. */
export async function sumPaidSubscriptionRevenueCents(args: { since: Date }): Promise<number> {
	const stripe = getStripeClient();
	const created = { gte: Math.floor(args.since.getTime() / 1000) };
	let total = 0;
	let startingAfter: string | undefined;
	for (;;) {
		const page = await stripe.invoices.list({
			status: "paid",
			created,
			limit: PAGE_SIZE,
			...(startingAfter ? { starting_after: startingAfter } : {}),
		});
		total += sumPaidSubscriptionInvoices(page.data);
		if (!page.has_more || page.data.length === 0) break;
		startingAfter = page.data[page.data.length - 1].id;
	}
	return total;
}
