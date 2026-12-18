"use client";

import { NovelEditor } from "@admin/component/novel-editor";
import {
	canPublishAnnouncement,
	resolvePublishOutcome,
} from "@admin/component/updates/composer-logic";
import { POST_AS_CLUB, PostAsPicker } from "@admin/component/updates/PostAsPicker";
import { useAdminOrganization } from "@admin/hooks/use-admin-organization";
import { useCircleVideoUpload } from "@admin/lib/circle-video-upload";
import { getAdminPath } from "@admin/lib/links";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert } from "@repo/ui/components/alert";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/components/card";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@repo/ui/components/form";
import { Input } from "@repo/ui/components/input";
import { Switch } from "@repo/ui/components/switch";
import { toastError, toastSuccess } from "@repo/ui/components/toast";
import { useRouter } from "@shared/hooks/router";
import { orpc } from "@shared/lib/orpc-query-utils";
import { toSafeFilename } from "@shared/lib/safe-filename";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import type { JSONContent } from "novel";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

const formSchema = z.object({
	title: z.string().min(1),
});

type FormValues = z.infer<typeof formSchema>;

interface CommunityAnnouncementFormProps {
	memberPostId?: string;
	/** `?audience=charity` on the new page; edits take it from the saved post. */
	audience?: "community" | "charity";
}

export function CommunityAnnouncementForm({
	memberPostId,
	audience = "community",
}: CommunityAnnouncementFormProps) {
	const t = useTranslations();
	const router = useRouter();
	const queryClient = useQueryClient();
	const { organizationId: orgId } = useAdminOrganization();
	const organizationId = orgId ?? "";
	const uploadVideo = useCircleVideoUpload(organizationId);

	const contentJsonRef = useRef<JSONContent | undefined>(undefined);
	const contentHtmlRef = useRef<string>("");
	const [hasBody, setHasBody] = useState(false);
	const [isUploading, setIsUploading] = useState(false);
	const [fallback, setFallback] = useState(false);
	const [notifyMembers, setNotifyMembers] = useState(true);
	const [postAs, setPostAs] = useState(POST_AS_CLUB);
	const [wellbeing, setWellbeing] = useState(false);

	const isEdit = !!memberPostId;

	const { data: existingPost } = useQuery({
		...orpc.memberPosts.admin.find.queryOptions({
			input: { memberPostId: memberPostId ?? "" },
		}),
		enabled: isEdit,
	});
	const isPublished = existingPost?.status === "published";
	const audienceType = existingPost?.audienceType === "charity" ? "charity" : audience;
	// Charity stories reuse this composer; only the headline strings differ.
	const copy = `admin.updates.${audienceType === "charity" ? "charity" : "community"}` as const;

	const form = useForm<FormValues>({
		resolver: zodResolver(formSchema),
		defaultValues: { title: "" },
	});

	useEffect(() => {
		if (existingPost) {
			form.reset({
				title: existingPost.title,
			});
			setWellbeing(existingPost.updateType === "wellbeing");
			contentJsonRef.current = existingPost.bodyJson as JSONContent | undefined;
			contentHtmlRef.current = existingPost.bodyHtml ?? "";
			setHasBody(Boolean((existingPost.bodyHtml ?? "").replace(/<[^>]*>/g, "").trim()));
		}
	}, [existingPost, form]);

	const createMutation = useMutation(orpc.memberPosts.admin.create.mutationOptions());
	const updateMutation = useMutation(orpc.memberPosts.admin.update.mutationOptions());
	const publishMutation = useMutation(orpc.memberPosts.admin.publish.mutationOptions());
	const uploadUrlMutation = useMutation(
		orpc.memberPosts.admin.createImageUploadUrl.mutationOptions(),
	);

	const handleUploadImage = async (file: File): Promise<string> => {
		if (!organizationId) return "";
		setIsUploading(true);
		try {
			const { signedUploadUrl, path } = await uploadUrlMutation.mutateAsync({
				organizationId,
				filename: `${Date.now()}-${toSafeFilename(file.name)}`,
				fileSize: file.size,
			});
			const uploadResponse = await fetch(signedUploadUrl, {
				method: "PUT",
				body: file,
				headers: { "Content-Type": file.type },
			});
			if (!uploadResponse.ok) {
				throw new Error("Upload failed");
			}
			// Served via the signed-URL image proxy (private media bucket).
			return `/image-proxy/media/${path}`;
		} finally {
			setIsUploading(false);
		}
	};

	const title = form.watch("title");
	const publishReady = !isPublished && canPublishAnnouncement({ title, hasBody });

	const ensureDraftId = async (values: FormValues): Promise<string> => {
		if (isEdit && memberPostId) {
			await updateMutation.mutateAsync({
				memberPostId,
				title: values.title,
				updateType: audienceType === "community" && wellbeing ? "wellbeing" : null,
				bodyJson: contentJsonRef.current,
				bodyHtml: contentHtmlRef.current || null,
			});
			return memberPostId;
		}
		const created = await createMutation.mutateAsync({
			organizationId,
			audienceType,
			updateType: audienceType === "community" && wellbeing ? "wellbeing" : undefined,
			title: values.title,
			bodyJson: contentJsonRef.current,
			bodyHtml: contentHtmlRef.current || undefined,
		});
		return created.id;
	};

	const handleSaveDraft = form.handleSubmit(async (values) => {
		try {
			const id = await ensureDraftId(values);
			await queryClient.invalidateQueries({ queryKey: orpc.memberPosts.admin.list.key() });
			toastSuccess(t("admin.updates.form.notifications.draftSaved"));
			if (!isEdit) router.replace(getAdminPath(`/announcements/${id}`));
		} catch {
			toastError(t("admin.updates.form.notifications.error"));
		}
	});

	const handlePublish = form.handleSubmit(async (values) => {
		setFallback(false);
		try {
			const id = await ensureDraftId(values);
			const outcome = await publishMutation.mutateAsync({
				memberPostId: id,
				notifyMembers,
				postAsTrainerId: postAs === POST_AS_CLUB ? null : postAs,
			});
			const resolution = resolvePublishOutcome(outcome);
			await queryClient.invalidateQueries({ queryKey: orpc.memberPosts.admin.list.key() });
			await queryClient.invalidateQueries({ queryKey: orpc.memberPosts.admin.find.key() });

			if (resolution.kind === "success") {
				toastSuccess(t(`${copy}.published`));
				router.replace(getAdminPath("/updates"));
			} else {
				setFallback(true);
				toastError(t("admin.updates.form.notifications.publishFailed"));
			}
		} catch {
			toastError(t("admin.updates.form.notifications.error"));
		}
	});

	const isPending =
		createMutation.isPending || updateMutation.isPending || publishMutation.isPending;

	return (
		<div className="gap-4 grid grid-cols-1">
			<div className="mb-2 flex justify-start">
				<Button variant="link" size="sm" asChild className="px-0">
					<Link href={getAdminPath("/updates")}>
						<ArrowLeftIcon className="mr-1.5 size-4" />
						{t("admin.updates.form.backToList")}
					</Link>
				</Button>
			</div>

			<Card>
				<CardHeader className="gap-2 flex flex-row items-center justify-between">
					<CardTitle>
						{isEdit ? t(`${copy}.editTitle`) : t(`${copy}.createTitle`)}
					</CardTitle>
					{isPublished && (
						<Badge status="success">{t("admin.updates.form.publishedBadge")}</Badge>
					)}
				</CardHeader>
				<CardContent>
					<Form {...form}>
						<form className="gap-6 grid grid-cols-1">
							{/* Persistent audience banner — community-wide */}
							<Alert
								variant="info"
								className="gap-3 p-3 [&>svg]:size-5 [&>svg~*]:pl-0 flex items-center [&>svg]:static"
							>
								<UsersIcon className="size-5 shrink-0" />
								<div className="text-sm">
									<span className="font-semibold tracking-wide uppercase">
										{t("admin.updates.form.audienceMembers")}
									</span>
									: {t(`${copy}.audience`)}
								</div>
							</Alert>

							<FormField
								control={form.control}
								name="title"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("admin.updates.form.titleLabel")}</FormLabel>
										<FormControl>
											<Input {...field} disabled={isPublished} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>

							<div>
								<FormLabel>{t("admin.updates.form.content")}</FormLabel>
								<div className="mt-2 rounded-md border">
									<NovelEditor
										initialContent={
											existingPost?.bodyJson as JSONContent | undefined
										}
										onChange={({ json, html }) => {
											contentJsonRef.current = json;
											contentHtmlRef.current = html;
											setHasBody(
												Boolean(html.replace(/<[^>]*>/g, "").trim()),
											);
										}}
										onUploadImage={handleUploadImage}
										onUploadVideo={uploadVideo}
									/>
								</div>
							</div>

							{!isPublished && audienceType === "community" && (
								<label className="gap-2 text-sm flex items-center">
									<Switch checked={wellbeing} onCheckedChange={setWellbeing} />
									{t("admin.updates.community.wellbeingTag")}
									<span className="text-xs text-muted-foreground">
										{t("admin.updates.community.wellbeingTagHint")}
									</span>
								</label>
							)}

							{!isPublished && (
								<PostAsPicker
									value={postAs}
									onChange={setPostAs}
									i18nPrefix="admin.updates.community"
								/>
							)}

							{!isPublished && (
								<label className="gap-2 text-sm flex items-center">
									<Switch
										checked={notifyMembers}
										onCheckedChange={setNotifyMembers}
									/>
									{t("admin.updates.community.notifyMembers")}
									<span className="text-xs text-muted-foreground">
										{t("admin.updates.community.notifyMembersHint")}
									</span>
								</label>
							)}

							{fallback && (
								<Alert variant="warning">
									<p className="font-medium">
										{t("admin.updates.form.fallback.title")}
									</p>
									<p className="mt-1 text-sm">
										{t("admin.updates.form.fallback.body")}
									</p>
								</Alert>
							)}

							{!isPublished && (
								<div className="gap-3 flex justify-end">
									<Button
										type="button"
										variant="outline"
										onClick={handleSaveDraft}
										loading={isPending}
										disabled={isUploading}
									>
										{t("admin.updates.form.saveDraft")}
									</Button>
									<Button
										type="button"
										onClick={handlePublish}
										loading={isPending}
										disabled={isUploading || !publishReady}
									>
										{t(`${copy}.publish`)}
									</Button>
								</div>
							)}
						</form>
					</Form>
				</CardContent>
			</Card>
		</div>
	);
}
