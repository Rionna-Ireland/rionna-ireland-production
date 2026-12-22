import { db } from "@repo/database";
import { logger } from "@repo/logs";
import { STAFF_MEMBER_ROLES, STAFF_USER_ROLES } from "@repo/payments/lib/founding-member";

/** S13-11/S13-19: club role badge shown next to an author. */
export type AuthorRole = "expert" | "staff";

export interface AuthorIdentity {
	role: AuthorRole;
	/** Free-text expert tag ("vet"); only set for role "expert". */
	label: string | null;
}

const STAFF_MEMBER_ROLE_SET = new Set(STAFF_MEMBER_ROLES);
const STAFF_USER_ROLE_SET = new Set(STAFF_USER_ROLES);

/** Role-only view of {@link loadAuthorIdentities}. */
export async function loadAuthorRoles(
	organizationId: string,
	circleMemberIds: Array<string | null | undefined>,
): Promise<Map<string, AuthorRole>> {
	const identities = await loadAuthorIdentities(organizationId, circleMemberIds);
	return new Map([...identities].map(([id, identity]) => [id, identity.role]));
}

/**
 * Map Circle community-member ids → club role (+ expert label), in one batched
 * query (never per author). Precedence: expert
 * (`User.expertLabel`), then staff (org owner/admin or a global
 * admin/platformAdmin user). Any lookup failure degrades to "no badges" —
 * role is decoration and must never fail a feed or thread.
 */
export async function loadAuthorIdentities(
	organizationId: string,
	circleMemberIds: Array<string | null | undefined>,
): Promise<Map<string, AuthorIdentity>> {
	const roles = new Map<string, AuthorIdentity>();
	const ids = [...new Set(circleMemberIds.filter((id): id is string => Boolean(id)))];
	if (ids.length === 0) return roles;
	try {
		const members = await db.member.findMany({
			where: { organizationId, circleMemberId: { in: ids } },
			select: { circleMemberId: true, userId: true, role: true, user: { select: { role: true, expertLabel: true } } },
		});
		if (members.length === 0) return roles;
		for (const member of members) {
			if (!member.circleMemberId) continue;
			if (member.user?.expertLabel?.trim()) {
				roles.set(member.circleMemberId, { role: "expert", label: member.user.expertLabel.trim() });
			} else if (
				STAFF_MEMBER_ROLE_SET.has(member.role) ||
				(member.user?.role != null && STAFF_USER_ROLE_SET.has(member.user.role))
			) {
				roles.set(member.circleMemberId, { role: "staff", label: null });
			}
		}
	} catch (error) {
		logger.warn("[Circle] author role lookup failed; serving without badges", {
			organizationId,
			error: String(error),
		});
	}
	return roles;
}

interface PostLike {
	id: string;
	kind?: string;
	spaceId: string | null;
	authorName: string | null;
	authorAvatarUrl?: string | null;
	/**
	 * Circle community-member id of the author (used server-side for `isOwn`
	 * and `authorRole`). Clients must not display or key identity off this field.
	 */
	authorCircleMemberId?: string | null;
	isAnnouncement?: boolean;
	authorRole?: AuthorRole | null;
	authorRoleLabel?: string | null;
}

/**
 * Stamp announcement flag and author role onto Circle post
 * items (feed items or a post detail). Poll/story rows are ours, not Circle's,
 * and pass through untouched.
 */
export async function enrichPosts<T extends PostLike>(
	organizationId: string,
	posts: T[],
	opts: { announcementSpaceId?: string | number | null },
): Promise<T[]> {
	const circlePosts = posts.filter((p) => p.kind !== "poll" && p.kind !== "story");
	if (circlePosts.length === 0) return posts;
	const roles = await loadAuthorIdentities(
		organizationId,
		circlePosts.map((p) => p.authorCircleMemberId),
	);
	const announcementSpace =
		opts.announcementSpaceId === undefined || opts.announcementSpaceId === null
			? null
			: String(opts.announcementSpaceId);
	return posts.map((post) => {
		if (post.kind === "poll" || post.kind === "story") return post;
		const identity = post.authorCircleMemberId ? roles.get(post.authorCircleMemberId) : undefined;
		return {
			...post,
			isAnnouncement: announcementSpace !== null && post.spaceId === announcementSpace,
			authorRole: identity?.role ?? null,
			authorRoleLabel: identity?.label ?? null,
		};
	});
}

interface CommentLike {
	id: string;
	authorName: string | null;
	authorAvatarUrl: string | null;
	authorCircleMemberId: string | null;
	authorRole?: AuthorRole | null;
	authorRoleLabel?: string | null;
	replies: CommentLike[];
}

/**
 * S13-11/S13-19: stamp role and expert label onto comments (and their
 * replies) in place, in one batched lookup.
 */
export async function enrichComments(
	organizationId: string,
	comments: CommentLike[],
): Promise<void> {
	const every = comments.flatMap((c) => [c, ...c.replies]);
	const identities = await loadAuthorIdentities(
		organizationId,
		every.map((c) => c.authorCircleMemberId),
	);
	for (const comment of every) {
		const identity = comment.authorCircleMemberId
			? identities.get(comment.authorCircleMemberId)
			: undefined;
		comment.authorRole = identity?.role ?? null;
		comment.authorRoleLabel = identity?.label ?? null;
	}
}
