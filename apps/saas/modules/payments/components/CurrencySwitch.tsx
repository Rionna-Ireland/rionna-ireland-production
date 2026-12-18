"use client";

import { cn } from "@repo/ui";
import type { MembershipCurrency } from "@repo/utils";
import { useTranslations } from "next-intl";

const OPTIONS = [
	{ id: "EUR", symbol: "€", labelKey: "eur" },
	{ id: "GBP", symbol: "£", labelKey: "gbp" },
] as const;

/** Small € / £ toggle: detection by country is wrong for VPNs and travellers. */
export function CurrencySwitch({
	value,
	onChange,
}: {
	value: MembershipCurrency;
	onChange: (value: MembershipCurrency) => void;
}) {
	const t = useTranslations("pricing.membershipInterval");
	return (
		<div role="group" aria-label={t("currencyLegend")} className="gap-1 flex self-end">
			{OPTIONS.map((option) => (
				<button
					key={option.id}
					type="button"
					aria-pressed={value === option.id}
					aria-label={t(option.labelKey)}
					onClick={() => onChange(option.id)}
					className={cn(
						"size-8 text-sm font-medium rounded-md border focus-visible:ring-2 focus-visible:ring-ring",
						value === option.id
							? "border-accent bg-accent/10"
							: "border-border text-muted-foreground hover:border-foreground/40",
					)}
				>
					{option.symbol}
				</button>
			))}
		</div>
	);
}
