export const MEMBERSHIP_CURRENCIES = ["EUR", "GBP"] as const;
export type MembershipCurrency = (typeof MEMBERSHIP_CURRENCIES)[number];

/** Vercel sets this to the visitor's ISO country code. */
export const COUNTRY_HEADER = "x-vercel-ip-country";

/** Cookie holding a visitor's manual € / £ choice on the marketing site. */
export const CURRENCY_COOKIE = "rionna_currency";

/** GB (which includes Northern Ireland) pays in pounds; anything else, or unknown, in euro. */
export function currencyForCountry(country?: string | null): MembershipCurrency {
	return country?.trim().toUpperCase() === "GB" ? "GBP" : "EUR";
}

/** Parses "gbp" / "EUR" style input; undefined for anything else. */
export function parseCurrency(value?: string | null): MembershipCurrency | undefined {
	const upper = value?.trim().toUpperCase();
	return MEMBERSHIP_CURRENCIES.find((c) => c === upper);
}

/** Precedence: explicit choice (URL or saved), then the country header, then EUR. */
export function resolveCurrency(
	choice?: string | null,
	country?: string | null,
): MembershipCurrency {
	return parseCurrency(choice) ?? currencyForCountry(country);
}
