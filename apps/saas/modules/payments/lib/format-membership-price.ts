/** "19.99" stays "19.99"; whole amounts drop the cents ("199"). Currency symbol comes from Intl. */
export function membershipFormatOptions(amount: number, currency: string) {
	return {
		style: "currency" as const,
		currency,
		minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
	};
}

/** Whole-number saving over a year, rounded down so we never overstate it. 0 when there is none. */
export function yearlySaving(monthly: number, yearly: number): number {
	return Math.max(0, Math.floor(monthly * 12 - yearly + 1e-9));
}
