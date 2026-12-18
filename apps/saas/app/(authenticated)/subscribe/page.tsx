import { MembershipsClosedNotice } from "@auth/components/MembershipsClosedNotice";
import { getOrganizationList, getSession } from "@auth/lib/server";
import { requireTermsAccepted } from "@auth/lib/terms-gate";
import { getRequestCurrency } from "@payments/lib/request-currency";
import { listPurchases } from "@payments/lib/server";
import { canCheckoutBeforeLaunch } from "@repo/api/modules/payments/lib/checkout-eligibility";
import { db } from "@repo/database";
import { createPurchasesHelper } from "@repo/payments/lib/helper";
import { AuthWrapper } from "@shared/components/AuthWrapper";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { SubscribeButton } from "./SubscribeButton";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function SubscribePage({
	searchParams,
}: {
	searchParams: Promise<{ currency?: string | string[] }>;
}) {
	const session = await getSession();

	if (!session) {
		redirect("/login");
	}

	// Already subscribed: go to the app (or create-organization if there is no club yet)
	const purchases = await listPurchases();
	const { activePlan } = createPurchasesHelper(purchases);

	if (activePlan) {
		// Mirrors the (main) layout's org gate: redirecting without a Member row would loop.
		if ((await getOrganizationList()).length > 0) {
			redirect("/");
		}

		const t = await getTranslations("subscribe");
		return (
			<AuthWrapper>
				<p className="text-center">{t("membershipPending")}</p>
			</AuthWrapper>
		);
	}

	// Phase 1: resolve the single organization (Pink Connections)
	const organization = await db.organization.findFirst({
		select: { id: true, name: true, metadata: true },
	});

	if (!organization) {
		throw new Error("No organization found. Run the seed script first.");
	}

	await requireTermsAccepted("/subscribe");

	// S12-09 / D39: until launch, only invited users / staff may subscribe.
	if (!(await canCheckoutBeforeLaunch(session.user, organization.id, await headers()))) {
		return (
			<AuthWrapper>
				<MembershipsClosedNotice />
			</AuthWrapper>
		);
	}

	const t = await getTranslations("subscribe");
	return (
		<AuthWrapper>
			<h1 className="type-display-md">{t("title", { name: organization.name })}</h1>
			<p className="mt-1 mb-6 text-muted-foreground">{t("description")}</p>

			<SubscribeButton
				organizationId={organization.id}
				initialCurrency={await getRequestCurrency((await searchParams).currency)}
			/>
		</AuthWrapper>
	);
}
