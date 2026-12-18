import "server-only";
import {
	COUNTRY_HEADER,
	CURRENCY_COOKIE,
	type MembershipCurrency,
	resolveCurrency,
} from "@repo/utils";
import { cookies, headers } from "next/headers";
import { cache } from "react";

/** The visitor's currency: their saved € / £ choice, then Vercel's country header, then EUR. */
export const getVisitorCurrency = cache(async (): Promise<MembershipCurrency> => {
	const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
	return resolveCurrency(
		cookieStore.get(CURRENCY_COOKIE)?.value,
		headerStore.get(COUNTRY_HEADER),
	);
});

/** Monthly and yearly price text for a currency; UK falls back to the translated defaults. */
export function pickPrices(
	currency: MembershipCurrency,
	membership: { price?: string; annualPrice?: string; priceUk?: string; annualPriceUk?: string },
	defaults: { price: string; annualPrice: string; priceUk: string; annualPriceUk: string },
) {
	return currency === "GBP"
		? {
				monthly: membership.priceUk ?? defaults.priceUk,
				yearly: membership.annualPriceUk ?? defaults.annualPriceUk,
			}
		: {
				monthly: membership.price ?? defaults.price,
				yearly: membership.annualPrice ?? defaults.annualPrice,
			};
}
