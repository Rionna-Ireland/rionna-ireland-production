import { db, getPurchasesByUserId, getUserByEmail, getUserById } from "@repo/database";
import { config as i18nConfig, type Locale } from "@repo/i18n";
import { logger } from "@repo/logs";
import { sendEmail } from "@repo/mail";
import { createWelcomeNotification } from "@repo/notifications";
import { cancelSubscription, deleteCircleMember } from "@repo/payments";
import { getBaseUrl } from "@repo/utils";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, magicLink, openAPI, organization } from "better-auth/plugins";
import { adminAc, userAc } from "better-auth/plugins/admin/access";
import { parse as parseCookies } from "cookie";

import { config } from "./config";
import { apiErrorLogFields } from "./lib/api-error-log";
import { assertSignupAllowed } from "./lib/signup-guard";
import {
	assertTermsAccepted,
	hasAcceptedCurrentTermsInBody,
	recordSignupTermsAcceptance,
	SIGNUP_PATH,
} from "./lib/terms-acceptance";

// Stripe refuses to cancel these again; trying would block account deletion forever.
const ENDED_SUBSCRIPTION_STATUSES = new Set(["canceled", "incomplete_expired", "rejected_d29"]);

const getLocaleFromRequest = (request?: Request) => {
	const cookies = parseCookies(request?.headers.get("cookie") ?? "");
	return (cookies[i18nConfig.localeCookieName] as Locale) ?? i18nConfig.defaultLocale;
};

const appUrl = getBaseUrl(process.env.NEXT_PUBLIC_SAAS_URL, 3000);
const extraTrustedOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS
	? process.env.BETTER_AUTH_TRUSTED_ORIGINS.split(",").map((s) => s.trim())
	: [];

export const auth = betterAuth({
	baseURL: appUrl,
	trustedOrigins: [appUrl, ...extraTrustedOrigins],
	database: prismaAdapter(db, {
		provider: "postgresql",
	}),
	advanced: {
		database: {
			generateId: false,
		},
	},
	session: {
		expiresIn: config.sessionCookieMaxAge,
		freshAge: 0,
	},
	databaseHooks: {
		session: {
			create: {
				before: async (session) => {
					const user = await getUserById(session.userId);
					return {
						data: {
							...session,
							activeOrganizationId: user?.lastActiveOrganizationId ?? null,
						},
					};
				},
			},
		},
		user: {
			create: {
				after: async (createdUser, hookContext) => {
					if (!createdUser?.id) {
						return;
					}
					// S12-10: a real email sign-up (hooks.before already refused any
					// request without the current terms version) records the acceptance.
					// Used instead of hooks.after because this hook only fires for a row
					// actually created (not for a duplicate-email sign-up).
					if (
						hookContext?.path === SIGNUP_PATH &&
						hasAcceptedCurrentTermsInBody(hookContext.body)
					) {
						await recordSignupTermsAcceptance(createdUser.id);
					}
					try {
						await createWelcomeNotification(createdUser.id);
					} catch (error) {
						logger.error(error, {
							ctx: "createWelcomeNotification",
							userId: createdUser.id,
						});
					}
				},
			},
		},
	},
	account: {
		accountLinking: {
			enabled: true,
			trustedProviders: [],
		},
	},
	hooks: {
		before: createAuthMiddleware(async (ctx) => {
			// S12-09 / D39: while public signup is closed, only emails with a pending
			// invitation may sign up. Runs before the endpoint, so nothing is created.
			if (ctx.path === "/sign-up/email") {
				await assertSignupAllowed(ctx.body, ctx.headers);
				// S12-10: the sign-up form sends acceptedTermsVersion; refuse without it.
				assertTermsAccepted(ctx.body);
				return;
			}
			// S17-10: sign-up no longer verifies the mailbox, so listing pending
			// invitations for the session email would let anyone sign up with an
			// invited address and accept it. The emailed invitationId is the proof.
			if (ctx.path === "/organization/list-user-invitations") {
				throw new APIError("FORBIDDEN", { message: "Not available" });
			}
		}),
	},
	user: {
		additionalFields: {
			onboardingComplete: {
				type: "boolean",
				required: false,
			},
			locale: {
				type: "string",
				required: false,
			},
			lastActiveOrganizationId: {
				type: "string",
				required: false,
			},
			// D28: "platformAdmin" gives access to /platform (cross-org tooling).
			// "admin" is club staff, used by /admin. Both are stored in the User.role
			// column managed by better-auth's admin() plugin (only platformAdmin is a
			// plugin admin, see W-20 below).
			role: {
				type: "string",
				required: false,
			},
		},
		deleteUser: {
			enabled: true,
			// W-02: runs with the authenticated user before any row is deleted, so a
			// Stripe failure aborts the deletion cleanly (databaseHooks.user.delete
			// runs after sessions and accounts are already gone, outside a transaction).
			beforeDelete: async (user) => {
				const purchases = await getPurchasesByUserId(user.id);
				for (const purchase of purchases) {
					if (
						purchase.type === "SUBSCRIPTION" &&
						purchase.subscriptionId &&
						!ENDED_SUBSCRIPTION_STATUSES.has(purchase.status ?? "")
					) {
						await cancelSubscription(purchase.subscriptionId);
					}
				}

				// S1-04: Cascade user deletion to Circle member deletion
				const members = await db.member.findMany({ where: { userId: user.id } });
				for (const member of members) {
					if (!member.circleMemberId) {
						continue;
					}
					try {
						await deleteCircleMember(member.circleMemberId);
					} catch (error) {
						logger.error("Failed to delete Circle member during user deletion", {
							userId: user.id,
							memberId: member.id,
							circleMemberId: member.circleMemberId,
							error: error instanceof Error ? error.message : String(error),
						});
					}
				}
			},
		},
		changeEmail: {
			enabled: true,
			sendChangeEmailConfirmation: async ({ user: { email, name }, url }, request) => {
				const locale = getLocaleFromRequest(request);
				await sendEmail({
					to: email,
					templateId: "emailVerification",
					context: {
						url,
						name,
					},
					locale,
				});
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		// S17-10 (supersedes D39): no verification wall and no auto-sign-in gap.
		// Sign-up signs the user in and sends them straight to Stripe Checkout;
		// the membership paywall is the gate. Deliberately NOT derived from
		// config.enableSignup, so invited admins get the same behaviour.
		autoSignIn: true,
		requireEmailVerification: false,
		// The owner of an address squatted at sign-up recovers via reset.
		revokeSessionsOnPasswordReset: true,
		sendResetPassword: async ({ user, url }, request) => {
			const locale = getLocaleFromRequest(request);
			await sendEmail({
				to: user.email,
				templateId: "forgotPassword",
				context: {
					url,
					name: user.name,
				},
				locale,
			});
		},
		minPasswordLength: 8,
	},
	emailVerification: {
		// Always send, independent of config.enableSignup (see emailAndPassword).
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		sendVerificationEmail: async ({ user: { email, name }, url }, request) => {
			const locale = getLocaleFromRequest(request);
			await sendEmail({
				to: email,
				templateId: "emailVerification",
				context: {
					url,
					name,
				},
				locale,
			});
		},
	},
	// D36/D39: signup is open after launch (config.enableSignup); before launch the
	// hooks.before sign-up guard restricts it to invitees. The paywall is the real gate.
	plugins: [
		// W-20: only platformAdmin may use /api/auth/admin/*. Club staff ("admin") get
		// no plugin permissions; our own adminProcedure gates /admin. The roles keys are
		// also the only values set-role accepts.
		admin({
			adminRoles: ["platformAdmin"],
			roles: { platformAdmin: adminAc, admin: userAc, user: userAc },
		}),
		magicLink({
			disableSignUp: true,
			sendMagicLink: async ({ email, url }, ctx) => {
				const request = ctx?.request as Request;

				const locale = getLocaleFromRequest(request);
				await sendEmail({
					to: email,
					templateId: "magicLink",
					context: {
						url,
					},
					locale,
				});
			},
		}),
		organization({
			// W-03 / W-01: orgs are created by platform admins via db (platform create-org)
			// and never deleted through better-auth.
			allowUserToCreateOrganization: (user) => user.role === "platformAdmin",
			disableOrganizationDeletion: true,
			sendInvitationEmail: async ({ email, id, organization }, request) => {
				const locale = getLocaleFromRequest(request);
				const existingUser = await getUserByEmail(email);

				const url = new URL(
					existingUser ? "/login" : "/signup",
					getBaseUrl(process.env.NEXT_PUBLIC_SAAS_URL, 3000),
				);

				url.searchParams.set("invitationId", id);
				url.searchParams.set("email", email);

				await sendEmail({
					to: email,
					templateId: "organizationInvitation",
					locale,
					context: {
						organizationName: organization.name,
						url: url.toString(),
					},
				});
			},
		}),
		openAPI(),
	],
	onAPIError: {
		// The second argument is the full AuthContext (secret, options, provider
		// credentials) — never log it; see apiErrorLogFields.
		onError(error) {
			logger.error(error, { event: "better_auth_api_error", ...apiErrorLogFields(error) });
		},
	},
});

export type Session = typeof auth.$Infer.Session;

export type ActiveOrganization = NonNullable<
	Awaited<ReturnType<typeof auth.api.getFullOrganization>>
>;

export type Organization = typeof auth.$Infer.Organization;

export type OrganizationMemberRole = ActiveOrganization["members"][number]["role"];

export type OrganizationInvitationStatus = typeof auth.$Infer.Invitation.status;

export type OrganizationMetadata = Record<string, unknown> | undefined;
