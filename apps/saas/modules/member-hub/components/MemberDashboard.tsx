"use client";

import { orpc } from "@shared/lib/orpc-query-utils";
import { useQuery } from "@tanstack/react-query";

import { InstallAppCard } from "./InstallAppCard";
import { MembershipHero } from "./MembershipHero";
import { MyHorsesSection } from "./MyHorsesSection";
import { WhatsInTheAppStrip } from "./WhatsInTheAppStrip";

interface MemberDashboardProps {
	organizationId: string;
}

/** Orientation first (get the app); a membership that needs attention jumps above it. */
export function MemberDashboard({ organizationId }: MemberDashboardProps) {
	const { data: summary } = useQuery(orpc.payments.getSubscriptionSummary.queryOptions());
	const needsAttention =
		!!summary &&
		(summary.cancelAtPeriodEnd || !["active", "trialing"].includes(summary.status ?? "active"));

	return (
		<div className="gap-6 md:gap-8 flex flex-col">
			{needsAttention && <MembershipHero />}
			<InstallAppCard />
			<WhatsInTheAppStrip />
			{!needsAttention && <MembershipHero />}
			<MyHorsesSection organizationId={organizationId} />
		</div>
	);
}
