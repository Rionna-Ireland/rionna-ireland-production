import { config } from "@config";
import { isPublicSignupOpen, type MembershipCurrency } from "@repo/utils";

import type { JoinMode } from "./website-normalize";

/**
 * S12-09 / D39: the one place marketing decides where "Join" goes. While
 * public signup is closed every Join CTA points at the waitlist; flipping
 * NEXT_PUBLIC_PUBLIC_SIGNUP_OPEN at launch sends them all to SaaS signup.
 */
export interface JoinCta {
	mode: "signup" | "waitlist";
	href: string;
	/** true → absolute SaaS URL (plain <a>); false → locale-relative (LocaleLink). */
	external: boolean;
	/** Root-namespace label override while closed; null → keep the CTA's own copy. */
	labelKey: "waitlist.joinCta" | null;
}

export interface JoinCtaOptions {
	signupOpen?: boolean;
	saasUrl?: string;
	wireframeMode?: boolean;
	/** Admin-chosen mode; can only close signup, never open it past the env gate. */
	joinMode?: JoinMode;
	/** Client preview token: opens signup before launch, handed to SaaS `/api/preview`. */
	previewToken?: string;
	/** Passed to SaaS signup so it shows the same prices as the site. */
	currency?: MembershipCurrency;
}

const suffix = (sep: "?" | "&", currency?: MembershipCurrency) =>
	currency ? `${sep}currency=${currency}` : "";

export function getJoinCta({
	signupOpen = isPublicSignupOpen(),
	saasUrl = config.saasUrl,
	wireframeMode = config.wireframeMode,
	joinMode = "signup",
	previewToken,
	currency,
}: JoinCtaOptions = {}): JoinCta {
	if ((signupOpen || previewToken) && saasUrl && joinMode === "signup") {
		const base = saasUrl.replace(/\/$/, "");
		return {
			mode: "signup",
			href:
				previewToken && !signupOpen
					? `${base}/api/preview?token=${encodeURIComponent(previewToken)}${suffix("&", currency)}`
					: `${base}/signup${suffix("?", currency)}`,
			external: true,
			labelKey: null,
		};
	}

	return {
		mode: "waitlist",
		// In wireframe mode the waitlist IS the home page.
		href: wireframeMode ? "/#waitlist" : "/waitlist",
		external: false,
		labelKey: "waitlist.joinCta",
	};
}
