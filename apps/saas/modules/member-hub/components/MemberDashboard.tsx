"use client";

import { useActiveOrganization } from "@organizations/hooks/use-active-organization";
import { Reveal } from "@repo/ui/components/motion/Reveal";
import { orpc } from "@shared/lib/orpc-query-utils";
import { useQuery } from "@tanstack/react-query";
import { ArrowRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { InstallAppCard } from "./InstallAppCard";
import { HEALTHY_STATUSES, MembershipHero } from "./MembershipHero";
import { MyHorsesSection } from "./MyHorsesSection";
import { WhatsInTheAppStrip } from "./WhatsInTheAppStrip";

interface MemberDashboardProps {
	organizationId: string;
}

/** Orientation first (get the app); a membership that needs attention jumps above it. */
export function MemberDashboard({ organizationId }: MemberDashboardProps) {
	const t = useTranslations("app.memberHub.feedLink");
	const { activeOrganization } = useActiveOrganization();
	const { data: summary } = useQuery(orpc.payments.getSubscriptionSummary.queryOptions());
	const needsAttention =
		!!summary &&
		(summary.cancelAtPeriodEnd || !HEALTHY_STATUSES.has(summary.status ?? "active"));

	return (
		<div className="gap-6 md:gap-8 flex flex-col">
			{needsAttention && (
				<Reveal immediate delayMs={150}>
					<MembershipHero />
				</Reveal>
			)}
			<Reveal immediate delayMs={250}>
				<InstallAppCard />
			</Reveal>
			{activeOrganization ? (
				<Reveal>
					<Link
						href={`/${activeOrganization.slug}/feed`}
						className="press group gap-4 p-6 md:p-8 bg-page flex items-center justify-between rounded-xl border"
					>
						<span className="gap-1 flex flex-col">
							<span className="text-2xl leading-tight font-display text-foreground">
								{t("title")}
							</span>
							<span className="text-sm text-ink-variant">{t("body")}</span>
						</span>
						<ArrowRightIcon className="size-5 text-plum group-hover:translate-x-1 shrink-0 transition-transform" />
					</Link>
				</Reveal>
			) : null}
			<Reveal>
				<WhatsInTheAppStrip />
			</Reveal>
			{!needsAttention && (
				<Reveal>
					<MembershipHero />
				</Reveal>
			)}
			<Reveal>
				<MyHorsesSection organizationId={organizationId} />
			</Reveal>
		</div>
	);
}
