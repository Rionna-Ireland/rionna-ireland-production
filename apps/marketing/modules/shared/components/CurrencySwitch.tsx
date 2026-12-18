"use client";

import { CURRENCY_COOKIE, type MembershipCurrency } from "@repo/utils";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

const OPTIONS = [
	{ id: "EUR", symbol: "€", labelKey: "eur" },
	{ id: "GBP", symbol: "£", labelKey: "gbp" },
] as const;

/** Small € / £ toggle on the price card. The choice is saved in a cookie the server reads. */
export function CurrencySwitch({ value }: { value: MembershipCurrency }) {
	const t = useTranslations("membership.plan");
	const router = useRouter();

	const choose = (currency: MembershipCurrency) => {
		if (currency === value) return;
		document.cookie = `${CURRENCY_COOKIE}=${currency}; path=/; max-age=31536000; samesite=lax`;
		router.refresh();
	};

	return (
		<div role="group" aria-label={t("currencyLegend")} className="gap-1 flex">
			{OPTIONS.map((option) => (
				<button
					key={option.id}
					type="button"
					aria-pressed={value === option.id}
					aria-label={t(option.labelKey)}
					onClick={() => choose(option.id)}
					className={`size-8 text-sm font-medium focus-visible:ring-white rounded-md border focus-visible:ring-2 ${
						value === option.id
							? "border-white bg-white/15 text-white"
							: "border-white/25 text-white/70 hover:border-white/60"
					}`}
				>
					{option.symbol}
				</button>
			))}
		</div>
	);
}
