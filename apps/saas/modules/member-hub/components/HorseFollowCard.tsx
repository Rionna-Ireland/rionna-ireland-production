"use client";

import { cn } from "@repo/ui";
import { useTranslations } from "next-intl";
import Link from "next/link";

import { STRETCH } from "./community/FeedCards";
import { firstPhotoUrl } from "./my-horses-section-logic";

type HorseStatus = "IN_TRAINING" | "PRE_TRAINING" | "REHAB" | "RETIRED" | "SOLD";

export interface HorseFollowCardHorse {
	id: string;
	name: string;
	isFollowing: boolean;
	status?: HorseStatus | null;
	profileLine?: string | null;
	inviteOnly?: boolean;
	photos?: unknown;
	trainer?: { id: string; name: string; location?: string | null } | null;
}

interface HorseFollowCardProps {
	horse: HorseFollowCardHorse;
	isNextRun: boolean;
	/** S8-04 §5 org-level kill-switch: when `false` the Follow button is hidden. */
	followsEnabled: boolean;
	toggleDisabled: boolean;
	onToggle: (checked: boolean) => void;
	/** The horse page; the name link stretches over the whole card. */
	href?: string;
}

/** Mirrors the app's status pill colours (rionna-mobile status-pill.tsx). */
const STATUS_CLASS: Record<HorseStatus, string> = {
	IN_TRAINING: "border border-forest/25 bg-sage/60 text-forest",
	PRE_TRAINING: "border border-plum/30 bg-lilac-light/60 text-plum",
	REHAB: "bg-cream text-ink",
	RETIRED: "bg-cream text-ink-muted",
	SOLD: "bg-cream text-ink-muted",
};

const PILL =
	"h-[30px] flex-1 truncate rounded-md px-3 text-sm font-semibold inline-flex items-center justify-center";

/** Stables card as in the app (S13-04 §3): photo left; name, profile, trainer; status + Follow below. */
export function HorseFollowCard({
	horse,
	isNextRun,
	followsEnabled,
	toggleDisabled,
	onToggle,
	href,
}: HorseFollowCardProps) {
	const t = useTranslations("app.dashboard.myHorses");
	const photoUrl = firstPhotoUrl(horse.photos);
	const status = horse.status ?? "IN_TRAINING";
	const trainerLine = horse.trainer
		? [horse.trainer.name, horse.trainer.location?.trim()].filter(Boolean).join(", ")
		: null;

	return (
		<div
			className={cn(
				"gap-4 border-outline p-4 bg-white relative flex rounded-xl border",
				href && "hover:border-ink/30 hover:shadow-md transition-[border-color,box-shadow]",
			)}
		>
			<div className="bg-cream min-h-[146px] w-[86px] shrink-0 overflow-hidden rounded-lg">
				{photoUrl ? (
					<img
						src={photoUrl}
						alt=""
						className="unmask unmask-up size-full object-cover"
					/>
				) : null}
			</div>

			<div className="min-w-0 gap-4 flex flex-1 flex-col justify-between">
				<div className="gap-2 flex flex-col">
					<h3 className="text-2xl leading-tight text-ink line-clamp-2 font-display">
						{href ? (
							<Link href={href} className={STRETCH}>
								{horse.name}
							</Link>
						) : (
							horse.name
						)}
					</h3>
					{horse.profileLine ? (
						<p className="text-sm text-ink-variant">{horse.profileLine}</p>
					) : null}
					{trainerLine ? (
						<p className="text-sm font-semibold text-label">{trainerLine}</p>
					) : null}
					{horse.inviteOnly ? (
						<span className="type-label px-2.5 py-1.5 bg-ice text-ink self-start rounded-[5px]">
							{t("private")}
						</span>
					) : null}
				</div>

				<div className="gap-1 flex">
					{isNextRun ? (
						<span className={cn(PILL, "border-ice bg-white text-ink border")}>
							{t("nextRun")}
						</span>
					) : (
						<span className={cn(PILL, STATUS_CLASS[status])}>
							{t(`status.${status}`)}
						</span>
					)}
					{followsEnabled ? (
						<button
							type="button"
							aria-pressed={horse.isFollowing}
							aria-label={t("toggleLabel", { name: horse.name })}
							disabled={toggleDisabled}
							onClick={() => onToggle(!horse.isFollowing)}
							className={cn(
								PILL,
								"press border-ink relative z-10 border disabled:opacity-60",
								horse.isFollowing
									? "bg-ink text-white"
									: "bg-white text-ink hover:bg-cream",
							)}
						>
							{horse.isFollowing ? t("following") : t("follow")}
						</button>
					) : null}
				</div>
			</div>
		</div>
	);
}
