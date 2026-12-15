import { parseStatValue } from "@home/lib/parseStatValue";

/** "€49" monthly + "€450" yearly → "€138"; null when either won't parse or there's no saving. */
export function annualSaving(monthly: string, yearly: string): string | null {
	const m = parseStatValue(monthly);
	const y = parseStatValue(yearly);
	if (!m || !y) return null;
	const saving = Math.round(m.number * 12 - y.number);
	return saving > 0 ? `${y.prefix}${saving}${y.suffix}` : null;
}
