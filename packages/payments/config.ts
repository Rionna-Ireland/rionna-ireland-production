import type { PaymentsConfig } from "./types";

export const config: PaymentsConfig = {
	billingAttachedTo: "user",
	requireActiveSubscription: true,
	plans: {
		membership: {
			recommended: true,
			prices: [
				{
					type: "subscription",
					priceId: process.env.PRICE_ID_MEMBERSHIP_MONTHLY,
					interval: "month",
					amount: 19.99,
					currency: "EUR",
				},
				{
					type: "subscription",
					priceId: process.env.PRICE_ID_MEMBERSHIP_YEARLY,
					interval: "year",
					amount: 199,
					currency: "EUR",
				},
				{
					type: "subscription",
					priceId: process.env.PRICE_ID_MEMBERSHIP_MONTHLY_GBP,
					interval: "month",
					amount: 16.99,
					currency: "GBP",
				},
				{
					type: "subscription",
					priceId: process.env.PRICE_ID_MEMBERSHIP_YEARLY_GBP,
					interval: "year",
					amount: 169,
					currency: "GBP",
				},
			],
		},
	},
};
