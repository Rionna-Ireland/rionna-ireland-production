import { parseStatValue } from "@home/lib/parseStatValue";

/** "€19.99" monthly + "€199" yearly → "€40"; null when either won't parse or there's no saving. Rounds down so it never overstates. */
export function annualSaving(monthly: string, yearly: string): string | null {
	const m = parseStatValue(monthly);
	const y = parseStatValue(yearly);
	if (!m || !y) return null;
	const saving = Math.floor(m.number * 12 - y.number + 1e-9);
	return saving > 0 ? `${y.prefix}${saving}${y.suffix}` : null;
}
