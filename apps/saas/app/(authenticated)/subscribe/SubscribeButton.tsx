"use client";

import {
	type MembershipInterval,
	MembershipIntervalPicker,
} from "@payments/components/MembershipIntervalPicker";
import { startMembershipCheckout } from "@payments/lib/start-membership-checkout";
import { Button } from "@repo/ui/components/button";
import type { MembershipCurrency } from "@repo/utils";
import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function SubscribeButton({
	organizationId,
	initialCurrency,
}: {
	organizationId: string;
	initialCurrency: MembershipCurrency;
}) {
	const t = useTranslations("subscribe");
	// Keeps the choice made on the signup form (?interval=year).
	const searchParams = useSearchParams();
	const [interval, setInterval] = useState<MembershipInterval>(
		searchParams.get("interval") === "year" ? "year" : "month",
	);
	const [currency, setCurrency] = useState(initialCurrency);
	const [loading, setLoading] = useState(false);

	const handleSubscribe = async () => {
		setLoading(true);

		try {
			window.location.href = await startMembershipCheckout(
				organizationId,
				interval,
				currency,
			);
		} catch {
			setLoading(false);
		}
	};

	return (
		<div className="gap-6 flex flex-col">
			<MembershipIntervalPicker
				value={interval}
				onChange={setInterval}
				currency={currency}
				onCurrencyChange={setCurrency}
			/>
			<Button
				className="w-full"
				variant="primary"
				onClick={handleSubscribe}
				loading={loading}
			>
				{t("submit")}
				<ArrowRightIcon className="ml-2 size-4" />
			</Button>
		</div>
	);
}
