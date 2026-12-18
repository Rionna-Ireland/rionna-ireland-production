import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";

import { getClubHorses, getClubOrganization } from "./club";
import { getVisitorCurrency } from "./currency";
import { getJoinCta, type JoinCta } from "./join-url";
import { hasPreviewAccess, PREVIEW_COOKIE } from "./preview-access";
import { normalizeWebsite, pickFeaturedHorses } from "./website-normalize";

export * from "./website-normalize";

export const getWebsiteContent = cache(async () => {
	const [org, horses] = await Promise.all([getClubOrganization(), getClubHorses()]);
	const content = normalizeWebsite(org.metadata?.website);
	return { content, featuredHorses: pickFeaturedHorses(horses, content.featuredHorseIds) };
});

/** Join CTA for the site chrome; reads only org metadata so a horse-query failure can't break it. */
export const getSiteJoinCta = cache(async (): Promise<JoinCta> => {
	const preview = (await cookies()).get(PREVIEW_COOKIE)?.value;
	return getJoinCta({
		joinMode: normalizeWebsite((await getClubOrganization()).metadata?.website).joinMode,
		previewToken: (await hasPreviewAccess(preview)) ? preview : undefined,
		currency: await getVisitorCurrency(),
	});
});
