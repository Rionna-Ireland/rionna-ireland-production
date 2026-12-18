import { getSession } from "@auth/lib/server";
import { ActivePlan } from "@payments/components/ActivePlan";
import { ChangePlan } from "@payments/components/ChangePlan";
import { listPurchasesQueryKey } from "@payments/lib/query-keys";
import { getRequestCurrency } from "@payments/lib/request-currency";
import { listPurchases } from "@payments/lib/server";
import { createPurchasesHelper } from "@repo/payments/lib/helper";
import { PageHeader } from "@shared/components/PageHeader";
import { SettingsList } from "@shared/components/SettingsList";
import { getServerQueryClient } from "@shared/lib/server";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
	const t = await getTranslations("settings.billing");

	return {
		title: t("title"),
	};
}

export default async function BillingSettingsPage() {
	const session = await getSession();
	const purchases = await listPurchases();

	const queryClient = getServerQueryClient();

	await queryClient.prefetchQuery({
		queryKey: listPurchasesQueryKey(),
		queryFn: () => purchases,
	});

	const { activePlan } = createPurchasesHelper(purchases);
	// Members keep paying in the currency they joined with.
	const currency = await getRequestCurrency(activePlan?.price?.currency);

	const t = await getTranslations("settings.billing");

	return (
		<>
			<PageHeader title={t("title")} subtitle={t("changePlan.description")} />

			<SettingsList>
				{activePlan && <ActivePlan />}
				<ChangePlan
					userId={session?.user.id}
					activePlanId={activePlan?.id}
					currency={currency}
				/>
			</SettingsList>
		</>
	);
}
