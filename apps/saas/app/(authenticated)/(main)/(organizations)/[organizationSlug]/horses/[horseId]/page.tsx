import { getActiveOrganization } from "@auth/lib/server";
import { HorseDetail } from "@member-hub/components/horse/HorseDetail";
import { loadHorseDetail } from "@member-hub/components/horse/load-horse-detail";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

export default async function MemberHorsePage({
	params,
}: {
	params: Promise<{ organizationSlug: string; horseId: string }>;
}) {
	const { organizationSlug, horseId } = await params;
	const activeOrganization = await getActiveOrganization(organizationSlug);
	if (!activeOrganization) {
		return notFound();
	}

	const data = await loadHorseDetail(horseId, activeOrganization.id, await headers());
	if (!data) {
		return notFound();
	}

	return (
		<HorseDetail
			horse={data.horse}
			organizationId={activeOrganization.id}
			homeHref={`/${organizationSlug}`}
			followsEnabled={data.followsEnabled}
		/>
	);
}
