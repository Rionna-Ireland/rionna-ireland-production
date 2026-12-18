"use client";

import { cn } from "@repo/ui";
import { MaskedText } from "@repo/ui/components/motion/MaskedText";
import { toastError } from "@repo/ui/components/toast";
import { orpc } from "@shared/lib/orpc-query-utils";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { isDisabledFollowResult } from "../my-horses-section-logic";
import type { HorseDetailView } from "./horse-detail-logic";

interface HorseDetailProps {
	horse: HorseDetailView;
	organizationId: string;
	/** Member home (`/<slug>`): the back link and where the store badges are. */
	homeHref: string;
	/** S8-04 §5 org-level kill switch: hides the Follow button when `false`. */
	followsEnabled: boolean;
}

const PILL =
	"h-[30px] min-w-0 flex-1 truncate rounded-md px-3 text-sm font-semibold inline-flex items-center justify-center";
const CARD = "rounded-xl border border-outline bg-white p-5 md:p-6";
const LABEL = "type-label text-label";

/**
 * Member horse page (web port of rionna-mobile `horse-detail-screen.tsx`):
 * hero, then story & pedigree, racing, updates, wellbeing, each hidden when
 * empty, and a nudge towards the app.
 */
export function HorseDetail({ horse, organizationId, homeHref, followsEnabled }: HorseDetailProps) {
	const t = useTranslations("app.horse");
	const hasWellbeing =
		!!horse.vetCheck ||
		!!horse.trainingLoad ||
		!!horse.retirementPlan ||
		horse.wellbeingUpdates.length > 0;

	return (
		<div className="max-w-3xl gap-4 mx-auto flex flex-col">
			<Link
				href={homeHref}
				className="gap-1.5 text-sm text-ink-variant hover:text-ink inline-flex items-center self-start"
			>
				<ArrowLeftIcon className="size-4" />
				{t("back")}
			</Link>

			<Hero horse={horse} organizationId={organizationId} followsEnabled={followsEnabled} />

			{horse.photos.length > 1 ? (
				<div className="gap-2 grid grid-cols-3">
					{horse.photos.slice(1).map((url) => (
						<img
							key={url}
							src={url}
							alt=""
							className="unmask unmask-up aspect-square w-full rounded-lg object-cover"
						/>
					))}
				</div>
			) : null}

			{horse.story || horse.pedigree.length > 0 ? (
				<section data-section="story" className={cn(CARD, "gap-4 flex flex-col")}>
					<h2 className={LABEL}>{t("storyLabel")}</h2>
					{horse.story ? (
						<p className="text-lg text-ink-variant whitespace-pre-line">
							{horse.story}
						</p>
					) : null}
					{horse.pedigree.length > 0 ? (
						<dl>
							{horse.pedigree.map((row) => (
								<div
									key={row.key}
									className="gap-4 py-2 border-ice flex items-center justify-between border-b last:border-b-0"
								>
									<dt className="type-label text-ink">
										{t(`pedigree.${row.key}`)}
									</dt>
									<dd className="text-label text-right">{row.value}</dd>
								</div>
							))}
						</dl>
					) : null}
				</section>
			) : null}

			{horse.nextEntry || horse.results.length > 0 ? (
				<section
					data-section="racing"
					className="gap-2 p-5 md:p-6 bg-ink text-white flex flex-col rounded-xl"
				>
					<h2 className="type-label text-ice">{t("racingLabel")}</h2>
					<ul className="[&>li]:border-white/12 [&>li:not(:last-child)]:border-b">
						{horse.nextEntry ? (
							<li className="gap-3 py-3 flex items-center justify-between">
								<span className="gap-1 flex flex-col">
									<span>{t("racingNext", { race: horse.nextEntry.race })}</span>
									<span className="type-label text-white/80">
										{horse.nextEntry.when}
									</span>
								</span>
								{horse.nextEntry.declared ? (
									<span className="px-3 py-1 text-sm font-semibold bg-lilac text-plum shrink-0 rounded-sm">
										{t("declared")}
									</span>
								) : null}
							</li>
						) : null}
						{horse.results.map((r) => (
							<li key={r.id} className="gap-1 py-3 flex flex-col">
								<span>
									{r.position
										? r.field
											? t("resultOfField", {
													race: r.race,
													position: r.position,
													field: r.field,
												})
											: t("result", { race: r.race, position: r.position })
										: r.outcome
											? `${r.race}, ${r.outcome}`
											: r.race}
								</span>
								<span className="type-label text-white/80">{r.date}</span>
							</li>
						))}
					</ul>
				</section>
			) : null}

			{horse.updates.length > 0 ? (
				<section data-section="updates" className="gap-2 flex flex-col">
					<h2 className={cn(LABEL, "px-1 pt-2")}>{t("updatesLabel")}</h2>
					{horse.updates.map((u) => (
						<article
							key={u.id}
							id={`update-${u.id}`}
							className={cn(CARD, "gap-3 scroll-mt-4 flex flex-col")}
						>
							<div className="gap-3 flex items-center justify-between">
								{u.type ? (
									<span className="type-label px-2.5 py-1.5 bg-ice text-ink rounded-[5px]">
										{t(`updateTypes.${u.type}`)}
									</span>
								) : (
									<span />
								)}
								<span className={LABEL}>{u.date}</span>
							</div>
							<h3 className="text-xl text-ink font-display">{u.title}</h3>
							<p className="text-ink-variant whitespace-pre-line">{u.bodyText}</p>
						</article>
					))}
				</section>
			) : null}

			{hasWellbeing ? (
				<section
					data-section="wellbeing"
					className="gap-2 p-5 md:p-6 bg-sage border-outline flex flex-col rounded-xl border"
				>
					<h2 className="type-label text-ink">{t("wellbeingLabel")}</h2>
					<ul className="[&>li]:border-forest/20 [&>li:not(:last-child)]:border-b">
						{horse.vetCheck ? (
							<WellbeingRow date={horse.vetCheck.date}>
								{t("vetCheck", { status: t(`vetStatus.${horse.vetCheck.status}`) })}
							</WellbeingRow>
						) : null}
						{horse.trainingLoad ? (
							<WellbeingRow>
								{t("trainingLoad", { load: t(`load.${horse.trainingLoad}`) })}
							</WellbeingRow>
						) : null}
						{horse.retirementPlan ? (
							<WellbeingRow>
								{t("retirementPlan", { plan: horse.retirementPlan })}
							</WellbeingRow>
						) : null}
						{horse.wellbeingUpdates.map((u) => (
							<li key={u.id}>
								<a
									href={`#update-${u.id}`}
									className="gap-3 py-2.5 flex items-center hover:opacity-80"
								>
									<span className="text-lg text-ink flex-1">{u.title}</span>
									<span className="type-label text-forest">{u.date}</span>
									<ArrowRightIcon className="size-4 text-ink shrink-0" />
								</a>
							</li>
						))}
					</ul>
				</section>
			) : null}

			<p className="p-5 text-ink-variant bg-cream rounded-xl">
				{t("appNudge")}{" "}
				<Link
					href={homeHref}
					className="font-semibold text-plum underline underline-offset-2"
				>
					{t("appNudgeLink")}
				</Link>
			</p>
		</div>
	);
}

function WellbeingRow({ date, children }: { date?: string | null; children: ReactNode }) {
	return (
		<li className="gap-3 py-2.5 flex items-center">
			<span className="text-lg text-ink flex-1">{children}</span>
			{date ? <span className="type-label text-forest">{date}</span> : null}
		</li>
	);
}

function Hero({
	horse,
	organizationId,
	followsEnabled,
}: {
	horse: HorseDetailView;
	organizationId: string;
	followsEnabled: boolean;
}) {
	const t = useTranslations("app.horse");
	const tCard = useTranslations("app.dashboard.myHorses");
	const queryClient = useQueryClient();
	const [isFollowing, setIsFollowing] = useState(horse.isFollowing);
	const photo = horse.photos[0];

	// Same triangle as MyHorsesSection: optimistic flip, roll back + toast on
	// error or a kill-switch `{ ok: false }`, invalidate list + feed on settle.
	function rollback(previous: boolean) {
		setIsFollowing(previous);
		toastError(tCard("followError"));
	}
	function onSettled() {
		void queryClient.invalidateQueries({ queryKey: orpc.horses.list.key() });
		void queryClient.invalidateQueries({ queryKey: orpc.circle.getMemberFeed.key() });
	}
	const followMutation = useMutation(
		orpc.horses.follow.mutationOptions({
			onMutate: () => setIsFollowing(true),
			onSuccess: (data) => isDisabledFollowResult(data) && rollback(false),
			onError: () => rollback(false),
			onSettled,
		}),
	);
	const unfollowMutation = useMutation(
		orpc.horses.unfollow.mutationOptions({
			onMutate: () => setIsFollowing(false),
			onSuccess: (data) => isDisabledFollowResult(data) && rollback(true),
			onError: () => rollback(true),
			onSettled,
		}),
	);
	const pending = followMutation.isPending || unfollowMutation.isPending;

	function toggle() {
		const vars = { horseId: horse.id, organizationId };
		if (!isFollowing) return followMutation.mutate(vars);
		// Unfollowing a private horse loses access to it (mobile confirms too).
		if (
			horse.inviteOnly &&
			!window.confirm(t("unfollowPrivateConfirm", { name: horse.name }))
		) {
			return;
		}
		unfollowMutation.mutate(vars);
	}

	return (
		<section className="bg-ink md:min-h-[440px] relative isolate min-h-[360px] overflow-hidden rounded-xl">
			{photo ? (
				<img
					src={photo}
					alt=""
					className="unmask unmask-up unmask-now inset-0 absolute -z-10 size-full object-cover"
				/>
			) : null}
			<div className="inset-0 from-ink/90 via-ink/40 absolute -z-10 bg-gradient-to-t to-transparent" />

			<div className="p-5 md:p-8 gap-6 text-white flex min-h-[inherit] flex-col justify-end">
				<div className="gap-2 flex flex-col">
					<MaskedText
						immediate
						as="h1"
						text={horse.name}
						className="text-4xl md:text-5xl leading-tight font-display"
					/>
					{horse.profileLine ? <p>{horse.profileLine}</p> : null}
					{horse.trainerLine ? <p>{horse.trainerLine}</p> : null}
					{horse.inviteOnly ? (
						<span className="type-label mt-1 px-2.5 py-1.5 bg-ice text-ink self-start rounded-[5px]">
							{tCard("private")}
						</span>
					) : null}
				</div>

				<div className="gap-1 max-w-md flex">
					{horse.nextEntry?.declared ? (
						<span className={cn(PILL, "bg-white text-ink")}>
							{t("declaredOn", { date: horse.nextEntry.declaredDate })}
						</span>
					) : (
						<span className={cn(PILL, "bg-white text-ink")}>
							{tCard(`status.${horse.status}`)}
						</span>
					)}
					{followsEnabled ? (
						<button
							type="button"
							aria-pressed={isFollowing}
							aria-label={tCard("toggleLabel", { name: horse.name })}
							disabled={pending}
							onClick={toggle}
							className={cn(
								PILL,
								"press border disabled:opacity-60",
								isFollowing
									? "border-ice bg-ice text-ink"
									: "border-white text-white hover:bg-white/10",
							)}
						>
							{isFollowing ? tCard("following") : tCard("follow")}
						</button>
					) : null}
				</div>
			</div>
		</section>
	);
}
