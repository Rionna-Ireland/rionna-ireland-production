import { COUNTRY_HEADER, resolveCurrency } from "@repo/utils";
import { headers } from "next/headers";

/** ?currency=GBP|EUR wins, then Vercel's country header, then EUR. */
export async function getRequestCurrency(param?: string | string[]) {
	const choice = Array.isArray(param) ? param[0] : param;
	return resolveCurrency(choice, (await headers()).get(COUNTRY_HEADER));
}
