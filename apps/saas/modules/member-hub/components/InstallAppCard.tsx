"use client";

import { useSession } from "@auth/hooks/use-session";
import { useActiveOrganization } from "@organizations/hooks/use-active-organization";
import { parseOrgMetadata } from "@repo/database/types";
import { BellRingIcon, DownloadIcon, HeartIcon, LogInIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";

const STEPS = [
	{ key: "step1", Icon: DownloadIcon, gesture: "gesture-download" },
	{ key: "step2", Icon: LogInIcon, gesture: "gesture-signin" },
	{ key: "step3", Icon: BellRingIcon, gesture: "gesture-bell" },
	{ key: "step4", Icon: HeartIcon, gesture: "gesture-heart" },
] as const;

export function InstallAppCard() {
	const t = useTranslations("app.memberHub.installApp");
	const { user } = useSession();
	const { activeOrganization } = useActiveOrganization();
	const rawMetadata =
		(activeOrganization?.metadata as unknown as string | null | undefined) ?? null;
	const metadata =
		typeof rawMetadata === "string" ? parseOrgMetadata(rawMetadata) : (rawMetadata ?? {});
	const iosUrl = metadata.appLinks?.iosUrl?.trim();
	const androidUrl = metadata.appLinks?.androidUrl?.trim();
	const comingSoon = (
		<span className="mt-2 type-label text-xs text-cream/70">{t("comingSoon")}</span>
	);

	return (
		<section className="grain p-6 md:p-10 bg-plum text-cream relative isolate overflow-hidden rounded-xl">
			<p className="text-xs tracking-wider text-lilac font-mono uppercase">{t("eyebrow")}</p>
			<h2 className="mt-3 text-3xl md:text-5xl leading-tight font-display">{t("title")}</h2>
			<p className="mt-3 md:text-lg max-w-2xl text-cream/80">{t("subtitle")}</p>

			<div className="mt-6 gap-x-5 gap-y-3 flex flex-wrap items-start">
				<div className="flex flex-col items-start">
					<StoreBadge href={iosUrl} className="inline-block">
						<img
							src="/store-badges/app-store-black.svg"
							alt={t("altIos")}
							width={120}
							height={40}
							className="h-10 w-auto"
						/>
					</StoreBadge>
					{!iosUrl && comingSoon}
				</div>
				<div className="flex flex-col items-start">
					{/* Google's PNG carries padding: 60px tall shows a 40px badge. */}
					<StoreBadge href={androidUrl} className="-my-2.5 -mx-2.5 inline-block">
						<img
							src="/store-badges/google-play.png"
							alt={t("altAndroid")}
							width={155}
							height={60}
							className="h-[60px] w-auto"
						/>
					</StoreBadge>
					{!androidUrl && comingSoon}
				</div>
			</div>

			<div className="mt-8">
				<p className="text-xs tracking-wider text-lilac font-mono uppercase">
					{t("howTitle")}
				</p>
				<ol className="mt-4 gap-3 sm:grid-cols-2 lg:grid-cols-4 grid">
					{STEPS.map(({ key, Icon, gesture }, i) => (
						<li
							key={key}
							className="wl-rise gap-3 p-5 border-cream/15 bg-cream/5 flex flex-col rounded-lg border"
							style={
								{
									"--d": `${i * 120}ms`,
								} as CSSProperties
							}
						>
							<div className="flex items-start justify-between">
								<span
									aria-hidden
									className="text-4xl text-lilac font-display leading-none"
								>
									{String(i + 1).padStart(2, "0")}
								</span>
								<Icon
									aria-hidden
									className={`${gesture} size-6 text-lilac`}
									strokeWidth={1.5}
								/>
							</div>
							<p className="text-lg leading-tight font-display">{t(`${key}Title`)}</p>
							<p className="text-sm text-cream/80 break-words">
								{t.rich(key, {
									email: user?.email ?? "",
									strong: (chunks) => (
										<strong className="font-semibold text-lilac-light break-all">
											{chunks}
										</strong>
									),
								})}
							</p>
						</li>
					))}
				</ol>
			</div>
		</section>
	);
}

/** Links to the store listing once Organization.metadata.appLinks has it; until then the badge is shown unlinked. */
function StoreBadge({
	href,
	className,
	children,
}: {
	href?: string;
	className: string;
	children: ReactNode;
}) {
	return href ? (
		<a href={href} target="_blank" rel="noopener" className={className}>
			{children}
		</a>
	) : (
		<span className={className}>{children}</span>
	);
}
