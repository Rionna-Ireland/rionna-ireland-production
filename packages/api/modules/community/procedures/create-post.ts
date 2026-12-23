import { createHash } from "node:crypto";

import { logger } from "@repo/logs";
import { createCommunityPost, db, parseOrgMetadata } from "@repo/database";
import { createCircleService, serializeNovelDocToCircle } from "@repo/payments/lib/circle";
import { z } from "zod";

import { runAfterResponse } from "../../../lib/after-response";
import { memberProcedure } from "../../../orpc/procedures";
import { invalidateMemberFeedCache } from "../../circle/lib/member-feed-cache";
import { onMemberPostCreated } from "../../inbox/activity-hooks";
import { fetchImageBytes } from "../../member-posts/lib/fetch-image-bytes";
import { excerptOf } from "../../moderation/excerpt";
import { recordAutoBlock } from "../../moderation/record-auto-block";
import { recordBlock } from "../../moderation/record-block";
import { screenAuto } from "../../moderation/screen-auto";
import { screenText } from "../../moderation/screen-text";
import { buildPostDoc } from "../lib/build-post-doc";
import { MAX_BODY_CHARS, MAX_POST_IMAGES, MAX_POST_VIDEOS, MAX_TITLE_CHARS, MIN_BODY_CHARS } from "../lib/limits";
import { type MediaTokenPayload, verifyMediaToken } from "../lib/media-token";
import { fetchMemberSpaces, getMemberSpacesCached, invalidateMemberSpacesCache, writeMemberSpacesCache } from "../lib/member-spaces";
import { checkPostRateLimit } from "../lib/rate-limit";
import { isMemberPostingAllowed, isPostableForMember, needsJoinToPost } from "../lib/space-settings";
import type { CreatePostResult } from "../lib/types";

const inputSchema = z
	.object({
		organizationId: z.string(),
		spaceId: z.string().min(1),
		title: z.string().trim().max(MAX_TITLE_CHARS).optional(),
		body: z.string().trim().max(MAX_BODY_CHARS).default(""),
		media: z.array(z.object({ mediaToken: z.string() })).max(MAX_POST_IMAGES + MAX_POST_VIDEOS).optional(),
	})
	.refine((v) => (v.title?.length ?? 0) > 0 || v.body.length >= MIN_BODY_CHARS || (v.media?.length ?? 0) > 0, {
		message: "Add a title, a longer post, or a photo or video.",
	});

/** Circle needs a post name; a post that is only media has no text to take one from. */
function mediaPostName(media: MediaTokenPayload[]): string {
	const photos = media.filter((m) => m.kind === "image").length;
	const parts = [
		photos > 0 && (photos === 1 ? "a photo" : `${photos} photos`),
		media.length > photos && "a video",
	].filter(Boolean);
	return `Shared ${parts.join(" and ")}`;
}

/**
 * Member-authored post → Circle (S12-02a). Every failure returns before any
 * Circle write — see the handler-order comments below; the tests assert
 * `circle.createPost` was never called on a failure path.
 */
export const createPost = memberProcedure
	.route({
		method: "POST",
		path: "/community/posts",
		tags: ["Community"],
		summary: "Create a member post",
	})
	.input(inputSchema)
	.handler(async ({ input, context: { user } }): Promise<CreatePostResult> => {
		const { organizationId, spaceId, title, body, media } = input;

		// Org lookup + kill-switch.
		const org = await db.organization.findUnique({ where: { id: organizationId } });
		const metadata = parseOrgMetadata(org?.metadata ?? null);
		if (!org?.slug || metadata.features?.communityPosting === false) {
			return { ok: false, reason: "not_allowed" };
		}

		// Member + author email.
		const member = await db.member.findFirst({
			where: { userId: user.id, organizationId },
			select: { id: true, circleMemberId: true },
		});
		if (!member?.circleMemberId) {
			return { ok: false, reason: "not_allowed" };
		}
		const dbUser = await db.user.findUnique({ where: { id: user.id }, select: { email: true } });
		if (!dbUser?.email) {
			return { ok: false, reason: "not_allowed" };
		}

		// Every media token must be ours, unexpired and issued to this member + org.
		const verified = (media ?? []).map((m) => verifyMediaToken(m.mediaToken, { memberId: member.id, orgId: organizationId }));
		const mediaItems = verified.filter((m): m is MediaTokenPayload => m !== null);
		if (
			mediaItems.length !== verified.length ||
			mediaItems.filter((m) => m.kind === "image").length > MAX_POST_IMAGES ||
			mediaItems.filter((m) => m.kind === "video").length > MAX_POST_VIDEOS
		) {
			return { ok: false, reason: "not_allowed" };
		}

		// Club admin opt-in for this space.
		if (!isMemberPostingAllowed(metadata, spaceId)) {
			return { ok: false, reason: "not_allowed" };
		}

		const circle = createCircleService(org.slug);

		// Circle-side membership + policy for this space (cached, else mint a
		// member token and fetch fresh).
		let spaces = getMemberSpacesCached(user.id, organizationId);
		if (!spaces) {
			const token = await circle.getMemberToken(member.circleMemberId);
			if (!token.ok) {
				return { ok: false, reason: "circle_failed" };
			}
			const fetched = await fetchMemberSpaces({
				...token.data,
				circleMemberId: member.circleMemberId,
			});
			if (!fetched) {
				return { ok: false, reason: "circle_failed" };
			}
			writeMemberSpacesCache(user.id, organizationId, fetched);
			spaces = fetched;
		}
		const space = spaces.find((s) => s.id === spaceId);
		if (!space || !isPostableForMember(space)) {
			return { ok: false, reason: "not_allowed" };
		}

		// Bad-word gate.
		const screenSubject = `${title ?? ""}\n${body}`;
		const screen = screenText(screenSubject, metadata.moderation?.extraBlockedWords);
		if (!screen.allowed) {
			runAfterResponse(recordBlock({
				organizationId,
				memberId: member.id,
				surface: "post",
				text: screenSubject,
				matches: screen.matches,
				targetSpaceId: spaceId,
			}));
			return { ok: false, reason: "blocked" };
		}

		// S12-08 auto-moderation (OpenAI) — after the free word gate, before any
		// membership change or rate-limit use. Fails open inside screenAuto.
		if (metadata.features?.autoModeration !== false) {
			const auto = await screenAuto(screenSubject, { organizationId, memberId: member.id, surface: "post" });
			if (!auto.allowed) {
				runAfterResponse(recordAutoBlock({
					organizationId,
					memberId: member.id,
					surface: "post",
					text: screenSubject,
					categories: auto.categories,
					scores: auto.scores,
					targetSpaceId: spaceId,
				}));
				return { ok: false, reason: "blocked" };
			}
		}

		// Join the member into a public space they haven't joined yet (Circle
		// only grants can_create_post to joined members). Runs after both
		// moderation gates and before the rate limit so a blocked post never
		// changes membership.
		if (needsJoinToPost(space)) {
			const joined = await circle.addSpaceMember({ spaceId, email: dbUser.email });
			if (!joined.ok) {
				logger.warn("community.post.join_failed", { organizationId, memberId: member.id, spaceId, reason: joined.reason });
				return { ok: false, reason: "circle_failed" };
			}
			invalidateMemberSpacesCache(user.id, organizationId);
			// Re-read the real policy now that the member has joined: the admin
			// token would happily post into a space Circle forbids members from
			// posting in, so this is the only honest check.
			const token = await circle.getMemberToken(member.circleMemberId);
			const refreshed = token.ok
				? await fetchMemberSpaces({ ...token.data, circleMemberId: member.circleMemberId })
				: null;
			if (!refreshed) {
				return { ok: false, reason: "circle_failed" };
			}
			writeMemberSpacesCache(user.id, organizationId, refreshed);
			const joinedSpace = refreshed.find((s) => s.id === spaceId);
			if (!joinedSpace?.canCreatePost || joinedSpace.isPostDisabled) {
				logger.warn("community.post.join_not_postable", { organizationId, memberId: member.id, spaceId });
				return { ok: false, reason: "not_allowed" };
			}
		}

		// Rate limits.
		const withinLimit = await checkPostRateLimit(member.id);
		if (!withinLimit) {
			return { ok: false, reason: "rate_limited" };
		}

		// Serialize the plain-text body to Circle's tiptap_body, passing any attached media through.
		const doc = buildPostDoc({ body, media: mediaItems });
		const serialized = await serializeNovelDocToCircle(doc, {}, { circle, fetchImageBytes });
		if (!serialized.ok) {
			return { ok: false, reason: "image_failed" };
		}

		const name = title || excerptOf(body, 80) || mediaPostName(mediaItems);
		const idempotencyKey = `member-post:${member.id}:${createHash("sha1")
			.update(`${spaceId}|${title ?? ""}|${body}|${mediaItems.map((m) => m.signedId).join(",")}`)
			.digest("hex")}`;

		const created = await circle.createPost({
			spaceId,
			name,
			tiptapBody: serialized.tiptapBody,
			attachments: serialized.attachments,
			authorEmail: dbUser.email,
			idempotencyKey,
		});
		if (!created.ok) {
			return { ok: false, reason: "circle_failed" };
		}

		await createCommunityPost({
			organizationId,
			memberId: member.id,
			circlePostId: created.data.circlePostId,
			circleSpaceId: spaceId,
			title: title ?? null,
			excerpt: excerptOf(body) || name,
			hasImage: mediaItems.some((m) => m.kind === "image"),
		});

		invalidateMemberFeedCache(user.id, organizationId);

		runAfterResponse(onMemberPostCreated({
			organizationId,
			circleSpaceId: spaceId,
			circlePostId: created.data.circlePostId,
			author: { userId: user.id, name: user.name ?? null },
		}));

		logger.info("community.post.created", {
			organizationId,
			memberId: member.id,
			spaceId,
			circlePostId: created.data.circlePostId,
		});

		return { ok: true, post: { circlePostId: created.data.circlePostId, spaceId } };
	});
