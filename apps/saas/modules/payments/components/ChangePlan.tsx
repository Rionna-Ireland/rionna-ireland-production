"use client";
import { PricingTable } from "@payments/components/PricingTable";
import type { MembershipCurrency } from "@repo/utils";
import { SettingsItem } from "@shared/components/SettingsItem";
import { useTranslations } from "next-intl";

export function ChangePlan({
	organizationId,
	userId,
	activePlanId,
	currency,
}: {
	organizationId?: string;
	userId?: string;
	activePlanId?: string;
	currency: MembershipCurrency;
}) {
	const t = useTranslations();

	return (
		<SettingsItem
			title={t("settings.billing.changePlan.title")}
			description={t("settings.billing.changePlan.description")}
		>
			<PricingTable
				organizationId={organizationId}
				userId={userId}
				activePlanId={activePlanId}
				currency={currency}
			/>
		</SettingsItem>
	);
}
