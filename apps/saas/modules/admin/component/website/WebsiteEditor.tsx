"use client";

import { useAdminOrganization } from "@admin/hooks/use-admin-organization";
import { config } from "@config";
import { copyTokens, marketingCopyDefaults, PAGE_COPY_MAX_LENGTH } from "@repo/i18n";
import { cn } from "@repo/ui";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card";
import { Input } from "@repo/ui/components/input";
import { Label } from "@repo/ui/components/label";
import {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
} from "@repo/ui/components/select";
import { Textarea } from "@repo/ui/components/textarea";
import { toastError, toastSuccess } from "@repo/ui/components/toast";
import { orpc } from "@shared/lib/orpc-query-utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDownIcon, ExternalLinkIcon, RotateCcwIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Fragment, useEffect, useMemo, useState } from "react";

import {
	fieldLabel,
	groupCopy,
	isAdvancedSection,
	layoutPage,
	PAGES,
	type PageId,
	type PageSection,
	sectionId,
	sectionTitle,
	startsOpen,
} from "./page-sections";
import { useWebsiteBlocks, type WebsiteBlockId } from "./website-blocks";

type Copy = Record<string, string>;

const withDefaults = (saved: Copy | undefined): Copy => ({ ...marketingCopyDefaults, ...saved });

/** Admin → Website: every page's text, photos, video and settings, section by section, one Save. */
export function WebsiteEditor() {
	const t = useTranslations("admin.pageCopy");
	const website = useWebsiteBlocks();
	const queryClient = useQueryClient();
	const { organizationId } = useAdminOrganization();

	const { data: settings } = useQuery({
		...orpc.settings.get.queryOptions({ input: { organizationId: organizationId ?? "" } }),
		enabled: !!organizationId,
	});
	const updateMutation = useMutation(orpc.settings.updatePageCopy.mutationOptions());

	const saved = useMemo(() => withDefaults(settings?.pageCopy), [settings]);
	const [values, setValues] = useState<Copy>(saved);
	const [page, setPage] = useState<PageId>("home");
	const [query, setQuery] = useState("");
	// Per-section open/closed once the admin has touched it; until then see startsOpen.
	const [opened, setOpened] = useState<Record<string, boolean>>({});

	useEffect(() => setValues(saved), [saved]);

	const unsaved = Object.keys(values).filter((k) => values[k] !== saved[k]);
	const broken = Object.keys(values).filter(
		(k) => copyTokens(values[k]).join() !== copyTokens(marketingCopyDefaults[k]).join(),
	);

	const dirty = unsaved.length > 0 || website.isDirty;

	useEffect(() => {
		if (!dirty) return;
		const warn = (e: BeforeUnloadEvent) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);

	const q = query.trim().toLowerCase();
	const keys = Object.keys(marketingCopyDefaults).filter((k) =>
		q
			? values[k].toLowerCase().includes(q) ||
				marketingCopyDefaults[k].toLowerCase().includes(q)
			: k.split(".")[0] === page,
	);
	const sections: PageSection[] = q
		? groupCopy(keys).map((g) => ({ ...g, blocks: [] }))
		: layoutPage(page, keys);
	const isOpen = (id: string, i: number) => !!q || (opened[id] ?? startsOpen(id, i));
	const allOpen = sections.every((g, i) => isOpen(g.id, i));
	const unsavedOn = (p: PageId) =>
		unsaved.some((k) => k.startsWith(`${p}.`)) ||
		layoutPage(
			p,
			Object.keys(marketingCopyDefaults).filter((k) => k.split(".")[0] === p),
		).some((s) => s.blocks.some((b) => website.changed.includes(b)));
	const editedOn = (p: PageId) =>
		Object.keys(values).filter(
			(k) => k.startsWith(`${p}.`) && values[k] !== marketingCopyDefaults[k],
		).length;

	async function save() {
		if (!organizationId) return;
		if (broken.length > 0) {
			// Reveal the broken fields: clear the search, go to their page, open their sections.
			setQuery("");
			setPage(broken[0].split(".")[0] as PageId);
			setOpened((cur) => ({
				...cur,
				...Object.fromEntries(broken.map((k) => [sectionId(k), true])),
			}));
			toastError(t("brokenTitle"), t("brokenHint"));
			return;
		}
		const pageCopy = Object.fromEntries(
			Object.entries(values).filter(
				([k, v]) => v.trim() && v.trim() !== marketingCopyDefaults[k],
			),
		);
		try {
			await website.save();
			if (unsaved.length > 0) await updateMutation.mutateAsync({ organizationId, pageCopy });
			await queryClient.invalidateQueries({ queryKey: orpc.settings.get.key() });
			toastSuccess(t("saved"));
		} catch {
			toastError(t("saveError"));
		}
	}

	if (!organizationId) return null;

	const pageName = (id: PageId) => {
		const n = editedOn(id);
		return `${t(`page.${id}`)}${n > 0 ? ` (${n} ${t("edited").toLowerCase()})` : ""}${unsavedOn(id) ? ` \u2022 ${t("unsavedBadge")}` : ""}`;
	};

	const pagePath = PAGES.find((p) => p.id === page)?.path;

	return (
		<div className="gap-4 pb-24 grid grid-cols-1">
			<p className="text-sm text-muted-foreground">{t("intro")}</p>

			<div className="relative">
				<SearchIcon className="size-4 left-3 absolute top-1/2 -translate-y-1/2 text-muted-foreground" />
				<Input
					className="pl-9"
					placeholder={t("search")}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					aria-label={t("search")}
				/>
			</div>

			<div className="gap-6 md:grid-cols-[14rem_1fr] grid grid-cols-1 items-start">
				{!q && (
					<>
						<Select value={page} onValueChange={(v) => setPage(v as PageId)}>
							<SelectTrigger className="md:hidden" aria-label={t("pages")}>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectGroup>
									{PAGES.filter((p) => !("advanced" in p)).map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{pageName(p.id)}
										</SelectItem>
									))}
								</SelectGroup>
								<SelectGroup>
									<SelectLabel>{t("advanced")}</SelectLabel>
									{PAGES.filter((p) => "advanced" in p).map((p) => (
										<SelectItem key={p.id} value={p.id}>
											{pageName(p.id)}
										</SelectItem>
									))}
								</SelectGroup>
							</SelectContent>
						</Select>
						<nav
							aria-label={t("pages")}
							className="gap-1 md:grid md:sticky md:top-4 hidden"
						>
							{PAGES.map((p, i) => (
								<Fragment key={p.id}>
									{"advanced" in p && !("advanced" in PAGES[i - 1]) && (
										<p className="px-3 pt-4 text-xs font-medium text-muted-foreground">
											{t("advanced")}
										</p>
									)}
									<Button
										type="button"
										className="min-h-9 h-auto justify-start text-left whitespace-normal"
										aria-current={page === p.id ? "page" : undefined}
										variant={page === p.id ? "primary" : "ghost"}
										onClick={() => setPage(p.id)}
									>
										{pageName(p.id)}
									</Button>
								</Fragment>
							))}
						</nav>
					</>
				)}

				<div className={cn("gap-4 min-w-0 grid", q && "md:col-span-2")}>
					{!q && (
						<div className="gap-3 flex flex-wrap items-center justify-between">
							<p className="text-sm text-muted-foreground">{t(`pageHint.${page}`)}</p>
							<div className="gap-2 flex">
								<Button
									type="button"
									variant="outline"
									onClick={() =>
										setOpened(
											Object.fromEntries(
												sections.map((g) => [g.id, !allOpen]),
											),
										)
									}
								>
									{allOpen ? t("closeAll") : t("openAll")}
								</Button>
								{pagePath !== undefined && config.marketingUrl && (
									<Button asChild variant="outline">
										<a
											href={`${config.marketingUrl}${pagePath}`}
											target="_blank"
											rel="noreferrer"
										>
											<ExternalLinkIcon className="size-4" /> {t("viewPage")}
										</a>
									</Button>
								)}
							</div>
						</div>
					)}

					{q && keys.length === 0 && (
						<p className="text-sm text-muted-foreground">{t("noResults")}</p>
					)}

					{sections.map((group, i) => {
						const open = isOpen(group.id, i);
						const unsavedHere = group.keys.filter((k) => unsaved.includes(k)).length;
						const brokenHere = group.keys.some((k) => broken.includes(k));
						const blocksDirty = group.blocks.some((b) => website.changed.includes(b));
						const title = group.extra
							? t(`sections.${group.id as "stats"}`)
							: group.id.includes(".")
								? sectionTitle(group.id)
								: t("main");
						return (
							<Card key={group.id}>
								<CardHeader className="p-0">
									<CardTitle className="text-base">
										<button
											type="button"
											className="gap-3 p-6 flex w-full items-center text-left"
											aria-expanded={open}
											aria-controls={`section-${group.id}`}
											disabled={!!q}
											onClick={() =>
												setOpened((cur) => ({ ...cur, [group.id]: !open }))
											}
										>
											<span className="mr-auto">
												{q &&
													`${pageName(group.id.split(".")[0] as PageId)} · `}
												{title}
											</span>
											{isAdvancedSection(group.id) && (
												<Badge status="info">{t("rarelyNeeded")}</Badge>
											)}
											{!open && brokenHere && (
												<Badge status="error">{t("needsFixing")}</Badge>
											)}
											{!open &&
												!brokenHere &&
												(unsavedHere > 0 || blocksDirty) && (
													<Badge status="warning">
														{t("unsavedBadge")}
													</Badge>
												)}
											{!q && (
												<ChevronDownIcon
													className={cn(
														"size-4 shrink-0",
														open && "rotate-180",
													)}
												/>
											)}
										</button>
									</CardTitle>
								</CardHeader>
								{/* hidden, not unmounted: closed uploads and edits must survive */}
								<CardContent
									id={`section-${group.id}`}
									hidden={!open}
									className="gap-5 grid"
								>
									{group.blocks.map((b) => (
										<div key={b} className="gap-4 grid">
											{website.blocks[b as WebsiteBlockId]}
										</div>
									))}
									{group.keys.map((key) => (
										<CopyField
											key={key}
											id={key}
											label={fieldLabel(key, group.id)}
											value={values[key]}
											original={marketingCopyDefaults[key]}
											unsaved={values[key] !== saved[key]}
											broken={broken.includes(key)}
											onChange={(v) =>
												setValues((cur) => ({ ...cur, [key]: v }))
											}
										/>
									))}
								</CardContent>
							</Card>
						);
					})}
				</div>
			</div>

			<div
				className={cn(
					"bottom-0 -mx-4 px-4 py-3 sticky z-10 border-t bg-background",
					"gap-3 flex flex-wrap items-center justify-end",
				)}
			>
				<span
					className="text-sm sm:w-auto mr-auto w-full text-muted-foreground"
					aria-live="polite"
				>
					{website.isDirty
						? t("unsavedSome")
						: unsaved.length > 0
							? t("unsaved", { count: unsaved.length })
							: t("allSaved")}
				</span>
				<Button
					type="button"
					variant="outline"
					disabled={!dirty}
					onClick={() => {
						setValues(saved);
						website.discard();
					}}
				>
					{t("discard")}
				</Button>
				<Button
					type="button"
					loading={updateMutation.isPending || website.saving}
					disabled={!dirty}
					onClick={save}
				>
					{t("save")}
				</Button>
			</div>
		</div>
	);
}

function CopyField({
	id,
	label,
	value,
	original,
	unsaved,
	broken,
	onChange,
}: {
	id: string;
	label: string;
	value: string;
	original: string;
	unsaved: boolean;
	broken: boolean;
	onChange: (v: string) => void;
}) {
	const t = useTranslations("admin.pageCopy");
	const edited = value !== original;
	const short = original.length <= 60 && !original.includes("\n");
	// Same tokens copyTokens checks, but in reading order for the hint.
	const tokens = original.match(/\{\s*\w+[^{}]*\}|<\/?[\w-]+\s*\/?>/g) ?? [];

	return (
		<div className="gap-1.5 grid">
			<div className="gap-2 flex items-center">
				<Label htmlFor={id}>{label}</Label>
				{edited && (
					<Badge status={unsaved ? "warning" : "success"}>
						{t(unsaved ? "unsavedBadge" : "edited")}
					</Badge>
				)}
				{edited && (
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="ml-auto"
						onClick={() => onChange(original)}
					>
						<RotateCcwIcon className="size-3.5" /> {t("reset")}
					</Button>
				)}
			</div>
			{short ? (
				<Input
					id={id}
					maxLength={PAGE_COPY_MAX_LENGTH}
					value={value}
					aria-invalid={broken || undefined}
					className={cn(broken && "border-destructive")}
					onChange={(e) => onChange(e.target.value)}
				/>
			) : (
				<Textarea
					id={id}
					rows={Math.min(6, Math.max(2, Math.ceil(original.length / 70)))}
					maxLength={PAGE_COPY_MAX_LENGTH}
					value={value}
					aria-invalid={broken || undefined}
					className={cn("resize-y", broken && "border-destructive")}
					onChange={(e) => onChange(e.target.value)}
				/>
			)}
			{tokens.length > 0 && (
				<p className={cn("text-xs", broken ? "text-destructive" : "text-muted-foreground")}>
					{t("tokens", { tokens: [...new Set(tokens)].join("  ") })}
				</p>
			)}
			{edited && (
				<p className="text-xs text-muted-foreground">
					{t("original")} <span className="italic">{original}</span>
				</p>
			)}
		</div>
	);
}
