/**
 * Prisma Zod Generator - Single File (inlined)
 * Auto-generated. Do not edit.
 */

import * as z from 'zod';
import { Prisma } from '../generated/client';
// File: TransactionIsolationLevel.schema.ts

export const TransactionIsolationLevelSchema = z.enum(['ReadUncommitted', 'ReadCommitted', 'RepeatableRead', 'Serializable'])

export type TransactionIsolationLevel = z.infer<typeof TransactionIsolationLevelSchema>;

// File: UserScalarFieldEnum.schema.ts

export const UserScalarFieldEnumSchema = z.enum(['id', 'name', 'email', 'emailVerified', 'image', 'createdAt', 'updatedAt', 'username', 'role', 'banned', 'banReason', 'banExpires', 'onboardingComplete', 'paymentsCustomerId', 'locale', 'displayUsername', 'twoFactorEnabled', 'lastActiveOrganizationId', 'pushEnabled', 'pushPreferences', 'emailPreferences', 'expertLabel'])

export type UserScalarFieldEnum = z.infer<typeof UserScalarFieldEnumSchema>;

// File: SessionScalarFieldEnum.schema.ts

export const SessionScalarFieldEnumSchema = z.enum(['id', 'expiresAt', 'ipAddress', 'userAgent', 'userId', 'impersonatedBy', 'activeOrganizationId', 'token', 'createdAt', 'updatedAt'])

export type SessionScalarFieldEnum = z.infer<typeof SessionScalarFieldEnumSchema>;

// File: AccountScalarFieldEnum.schema.ts

export const AccountScalarFieldEnumSchema = z.enum(['id', 'accountId', 'providerId', 'userId', 'accessToken', 'refreshToken', 'idToken', 'expiresAt', 'password', 'accessTokenExpiresAt', 'refreshTokenExpiresAt', 'scope', 'createdAt', 'updatedAt'])

export type AccountScalarFieldEnum = z.infer<typeof AccountScalarFieldEnumSchema>;

// File: VerificationScalarFieldEnum.schema.ts

export const VerificationScalarFieldEnumSchema = z.enum(['id', 'identifier', 'value', 'expiresAt', 'createdAt', 'updatedAt'])

export type VerificationScalarFieldEnum = z.infer<typeof VerificationScalarFieldEnumSchema>;

// File: PasskeyScalarFieldEnum.schema.ts

export const PasskeyScalarFieldEnumSchema = z.enum(['id', 'name', 'publicKey', 'userId', 'credentialID', 'counter', 'deviceType', 'backedUp', 'transports', 'aaguid', 'createdAt'])

export type PasskeyScalarFieldEnum = z.infer<typeof PasskeyScalarFieldEnumSchema>;

// File: TwoFactorScalarFieldEnum.schema.ts

export const TwoFactorScalarFieldEnumSchema = z.enum(['id', 'secret', 'backupCodes', 'userId'])

export type TwoFactorScalarFieldEnum = z.infer<typeof TwoFactorScalarFieldEnumSchema>;

// File: OrganizationScalarFieldEnum.schema.ts

export const OrganizationScalarFieldEnumSchema = z.enum(['id', 'name', 'slug', 'logo', 'createdAt', 'metadata', 'paymentsCustomerId'])

export type OrganizationScalarFieldEnum = z.infer<typeof OrganizationScalarFieldEnumSchema>;

// File: MemberScalarFieldEnum.schema.ts

export const MemberScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'userId', 'role', 'createdAt', 'circleMemberId', 'circleProvisionedAt', 'circleStatus', 'circleRefreshToken', 'circleProfileConfirmedAt', 'circleAccessToken', 'circleAccessTokenExpiresAt', 'circleLastSeenNotificationId', 'circleLastPolledAt', 'inboxUnseenCount', 'foundingMember'])

export type MemberScalarFieldEnum = z.infer<typeof MemberScalarFieldEnumSchema>;

// File: InvitationScalarFieldEnum.schema.ts

export const InvitationScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'email', 'role', 'status', 'expiresAt', 'inviterId', 'createdAt'])

export type InvitationScalarFieldEnum = z.infer<typeof InvitationScalarFieldEnumSchema>;

// File: PurchaseScalarFieldEnum.schema.ts

export const PurchaseScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'userId', 'type', 'customerId', 'subscriptionId', 'priceId', 'status', 'createdAt', 'updatedAt'])

export type PurchaseScalarFieldEnum = z.infer<typeof PurchaseScalarFieldEnumSchema>;

// File: NotificationScalarFieldEnum.schema.ts

export const NotificationScalarFieldEnumSchema = z.enum(['id', 'userId', 'type', 'data', 'link', 'read', 'createdAt', 'updatedAt'])

export type NotificationScalarFieldEnum = z.infer<typeof NotificationScalarFieldEnumSchema>;

// File: UserNotificationPreferenceScalarFieldEnum.schema.ts

export const UserNotificationPreferenceScalarFieldEnumSchema = z.enum(['id', 'userId', 'type', 'target', 'createdAt'])

export type UserNotificationPreferenceScalarFieldEnum = z.infer<typeof UserNotificationPreferenceScalarFieldEnumSchema>;

// File: HorseScalarFieldEnum.schema.ts

export const HorseScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'slug', 'name', 'providerEntityId', 'providerLastSync', 'status', 'bio', 'story', 'trainerNotes', 'photos', 'pedigree', 'ownershipBlurb', 'colour', 'sex', 'foaledOn', 'foaledPlace', 'foaledCountry', 'circleSpaceId', 'circleSpaceStatus', 'circleSpaceProvisionedAt', 'circleSpaceVisibility', 'inviteOnly', 'trainerId', 'sortOrder', 'publishedAt', 'publicProfileAt', 'latestEntryId', 'nextEntryId', 'createdAt', 'updatedAt'])

export type HorseScalarFieldEnum = z.infer<typeof HorseScalarFieldEnumSchema>;

// File: HorseFollowScalarFieldEnum.schema.ts

export const HorseFollowScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'userId', 'horseId', 'createdAt'])

export type HorseFollowScalarFieldEnum = z.infer<typeof HorseFollowScalarFieldEnumSchema>;

// File: PollScalarFieldEnum.schema.ts

export const PollScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'createdByUserId', 'question', 'scope', 'circleSpaceId', 'status', 'publishedAt', 'closesAt', 'closedAt', 'notifiedAt', 'createdAt', 'updatedAt'])

export type PollScalarFieldEnum = z.infer<typeof PollScalarFieldEnumSchema>;

// File: PollOptionScalarFieldEnum.schema.ts

export const PollOptionScalarFieldEnumSchema = z.enum(['id', 'pollId', 'label', 'sortOrder'])

export type PollOptionScalarFieldEnum = z.infer<typeof PollOptionScalarFieldEnumSchema>;

// File: PollVoteScalarFieldEnum.schema.ts

export const PollVoteScalarFieldEnumSchema = z.enum(['id', 'pollId', 'optionId', 'userId', 'createdAt', 'updatedAt'])

export type PollVoteScalarFieldEnum = z.infer<typeof PollVoteScalarFieldEnumSchema>;

// File: PartnerOfferScalarFieldEnum.schema.ts

export const PartnerOfferScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'title', 'partnerName', 'category', 'description', 'imageUrl', 'discountCode', 'redeemUrl', 'howToRedeem', 'validUntil', 'active', 'sortOrder', 'createdAt', 'updatedAt'])

export type PartnerOfferScalarFieldEnum = z.infer<typeof PartnerOfferScalarFieldEnumSchema>;

// File: CharityConfigScalarFieldEnum.schema.ts

export const CharityConfigScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'charityName', 'description', 'logoUrl', 'websiteUrl', 'percentage', 'startDate', 'endedAt', 'goalCents', 'manualOverrideCents', 'pollId', 'stripeRevenueCents', 'revenueSyncedAt', 'currency', 'createdAt', 'updatedAt'])

export type CharityConfigScalarFieldEnum = z.infer<typeof CharityConfigScalarFieldEnumSchema>;

// File: CharityScalarFieldEnum.schema.ts

export const CharityScalarFieldEnumSchema = z.enum(['id', 'charityConfigId', 'name', 'description', 'url', 'logoUrl', 'sortOrder', 'active', 'createdAt', 'updatedAt'])

export type CharityScalarFieldEnum = z.infer<typeof CharityScalarFieldEnumSchema>;

// File: TrainerScalarFieldEnum.schema.ts

export const TrainerScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'name', 'location', 'meta', 'userId', 'createdAt', 'updatedAt'])

export type TrainerScalarFieldEnum = z.infer<typeof TrainerScalarFieldEnumSchema>;

// File: JockeyScalarFieldEnum.schema.ts

export const JockeyScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'name', 'meta', 'createdAt', 'updatedAt'])

export type JockeyScalarFieldEnum = z.infer<typeof JockeyScalarFieldEnumSchema>;

// File: CourseScalarFieldEnum.schema.ts

export const CourseScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'name', 'country', 'surface', 'createdAt'])

export type CourseScalarFieldEnum = z.infer<typeof CourseScalarFieldEnumSchema>;

// File: MeetingScalarFieldEnum.schema.ts

export const MeetingScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'courseId', 'date', 'createdAt', 'updatedAt'])

export type MeetingScalarFieldEnum = z.infer<typeof MeetingScalarFieldEnumSchema>;

// File: RaceScalarFieldEnum.schema.ts

export const RaceScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'meetingId', 'postTime', 'name', 'raceType', 'distanceFurlongs', 'className', 'prizeMoney', 'goingDescription', 'createdAt', 'updatedAt'])

export type RaceScalarFieldEnum = z.infer<typeof RaceScalarFieldEnumSchema>;

// File: RaceEntryScalarFieldEnum.schema.ts

export const RaceEntryScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'providerEntityId', 'horseId', 'raceId', 'status', 'draw', 'weightLbs', 'jockeyId', 'trainerId', 'finishingPosition', 'outcomeCode', 'beatenLengths', 'ratingAchieved', 'timeformComment', 'performanceRating', 'starRating', 'fieldSize', 'replayUrl', 'notifiedStates', 'createdAt', 'updatedAt'])

export type RaceEntryScalarFieldEnum = z.infer<typeof RaceEntryScalarFieldEnumSchema>;

// File: HorseWellbeingScalarFieldEnum.schema.ts

export const HorseWellbeingScalarFieldEnumSchema = z.enum(['id', 'horseId', 'vetCheckStatus', 'vetCheckedAt', 'trainingLoad', 'retirementPlan', 'createdAt', 'updatedAt'])

export type HorseWellbeingScalarFieldEnum = z.infer<typeof HorseWellbeingScalarFieldEnumSchema>;

// File: NewsPostScalarFieldEnum.schema.ts

export const NewsPostScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'slug', 'title', 'subtitle', 'featuredImageUrl', 'category', 'contentJson', 'contentHtml', 'publishedAt', 'notifyMembersOnPublish', 'notificationSentAt', 'authorUserId', 'createdAt', 'updatedAt'])

export type NewsPostScalarFieldEnum = z.infer<typeof NewsPostScalarFieldEnumSchema>;

// File: MemberPostScalarFieldEnum.schema.ts

export const MemberPostScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'authorUserId', 'audienceType', 'horseId', 'updateType', 'title', 'bodyJson', 'bodyHtml', 'videoUrl', 'status', 'circleSpaceId', 'circlePostId', 'publishedAt', 'publishError', 'createdAt', 'updatedAt'])

export type MemberPostScalarFieldEnum = z.infer<typeof MemberPostScalarFieldEnumSchema>;

// File: PushTokenScalarFieldEnum.schema.ts

export const PushTokenScalarFieldEnumSchema = z.enum(['id', 'userId', 'expoPushToken', 'deviceLabel', 'platform', 'lastSeenAt', 'createdAt'])

export type PushTokenScalarFieldEnum = z.infer<typeof PushTokenScalarFieldEnumSchema>;

// File: PushLogScalarFieldEnum.schema.ts

export const PushLogScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'userId', 'expoPushToken', 'title', 'body', 'data', 'triggerType', 'triggerRefId', 'status', 'error', 'sentAt', 'createdAt'])

export type PushLogScalarFieldEnum = z.infer<typeof PushLogScalarFieldEnumSchema>;

// File: StripeEventLogScalarFieldEnum.schema.ts

export const StripeEventLogScalarFieldEnumSchema = z.enum(['id', 'type', 'processedAt', 'completedAt'])

export type StripeEventLogScalarFieldEnum = z.infer<typeof StripeEventLogScalarFieldEnumSchema>;

// File: CommunityPostScalarFieldEnum.schema.ts

export const CommunityPostScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'memberId', 'circlePostId', 'circleSpaceId', 'title', 'excerpt', 'hasImage', 'createdAt', 'deletedAt', 'deletedBy'])

export type CommunityPostScalarFieldEnum = z.infer<typeof CommunityPostScalarFieldEnumSchema>;

// File: InboxItemScalarFieldEnum.schema.ts

export const InboxItemScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'userId', 'kind', 'groupKey', 'title', 'body', 'imageUrl', 'actorUserId', 'actorName', 'actorCount', 'data', 'refId', 'readAt', 'lastPushedAt', 'createdAt', 'updatedAt'])

export type InboxItemScalarFieldEnum = z.infer<typeof InboxItemScalarFieldEnumSchema>;

// File: ModerationFlagScalarFieldEnum.schema.ts

export const ModerationFlagScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'source', 'surface', 'memberId', 'targetPostId', 'targetCommentId', 'targetSpaceId', 'targetAuthorName', 'contentExcerpt', 'matchedTerms', 'reason', 'note', 'status', 'resolvedAt', 'resolvedByUserId', 'createdAt'])

export type ModerationFlagScalarFieldEnum = z.infer<typeof ModerationFlagScalarFieldEnumSchema>;

// File: WaitlistSignupScalarFieldEnum.schema.ts

export const WaitlistSignupScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'email', 'firstName', 'lastName', 'status', 'source', 'consentVersion', 'consentedAt', 'unsubscribeToken', 'unsubscribedAt', 'launchEmailSentAt', 'createdAt', 'updatedAt'])

export type WaitlistSignupScalarFieldEnum = z.infer<typeof WaitlistSignupScalarFieldEnumSchema>;

// File: LegalAcceptanceScalarFieldEnum.schema.ts

export const LegalAcceptanceScalarFieldEnumSchema = z.enum(['id', 'userId', 'organizationId', 'document', 'version', 'source', 'acceptedAt'])

export type LegalAcceptanceScalarFieldEnum = z.infer<typeof LegalAcceptanceScalarFieldEnumSchema>;

// File: ClubEventMetaScalarFieldEnum.schema.ts

export const ClubEventMetaScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'circleEventId', 'type', 'startsAt', 'questionsPostId', 'questionsSpaceId', 'createdAt', 'updatedAt'])

export type ClubEventMetaScalarFieldEnum = z.infer<typeof ClubEventMetaScalarFieldEnumSchema>;

// File: PostAttributionScalarFieldEnum.schema.ts

export const PostAttributionScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'circlePostId', 'trainerId', 'createdAt'])

export type PostAttributionScalarFieldEnum = z.infer<typeof PostAttributionScalarFieldEnumSchema>;

// File: CommentAttributionScalarFieldEnum.schema.ts

export const CommentAttributionScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'circleCommentId', 'trainerId', 'createdAt'])

export type CommentAttributionScalarFieldEnum = z.infer<typeof CommentAttributionScalarFieldEnumSchema>;

// File: PinnedAnswerScalarFieldEnum.schema.ts

export const PinnedAnswerScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'circlePostId', 'circleCommentId', 'pinnedByUserId', 'pinnedAt'])

export type PinnedAnswerScalarFieldEnum = z.infer<typeof PinnedAnswerScalarFieldEnumSchema>;

// File: InsideTrackMetaScalarFieldEnum.schema.ts

export const InsideTrackMetaScalarFieldEnumSchema = z.enum(['id', 'organizationId', 'circlePostId', 'videoDurationSeconds', 'createdAt', 'updatedAt'])

export type InsideTrackMetaScalarFieldEnum = z.infer<typeof InsideTrackMetaScalarFieldEnumSchema>;

// File: SeedLedgerScalarFieldEnum.schema.ts

export const SeedLedgerScalarFieldEnumSchema = z.enum(['id', 'kind', 'externalId', 'meta', 'createdAt'])

export type SeedLedgerScalarFieldEnum = z.infer<typeof SeedLedgerScalarFieldEnumSchema>;

// File: SortOrder.schema.ts

export const SortOrderSchema = z.enum(['asc', 'desc'])

export type SortOrder = z.infer<typeof SortOrderSchema>;

// File: JsonNullValueInput.schema.ts

export const JsonNullValueInputSchema = z.enum(['JsonNull'])

export type JsonNullValueInput = z.infer<typeof JsonNullValueInputSchema>;

// File: NullableJsonNullValueInput.schema.ts

export const NullableJsonNullValueInputSchema = z.enum(['DbNull', 'JsonNull'])

export type NullableJsonNullValueInput = z.infer<typeof NullableJsonNullValueInputSchema>;

// File: QueryMode.schema.ts

export const QueryModeSchema = z.enum(['default', 'insensitive'])

export type QueryMode = z.infer<typeof QueryModeSchema>;

// File: JsonNullValueFilter.schema.ts

export const JsonNullValueFilterSchema = z.enum(['DbNull', 'JsonNull', 'AnyNull'])

export type JsonNullValueFilter = z.infer<typeof JsonNullValueFilterSchema>;

// File: NullsOrder.schema.ts

export const NullsOrderSchema = z.enum(['first', 'last'])

export type NullsOrder = z.infer<typeof NullsOrderSchema>;

// File: PurchaseType.schema.ts

export const PurchaseTypeSchema = z.enum(['SUBSCRIPTION', 'ONE_TIME'])

export type PurchaseType = z.infer<typeof PurchaseTypeSchema>;

// File: NotificationType.schema.ts

export const NotificationTypeSchema = z.enum(['WELCOME', 'APP_UPDATE', 'EXPERT_ANSWER'])

export type NotificationType = z.infer<typeof NotificationTypeSchema>;

// File: NotificationTarget.schema.ts

export const NotificationTargetSchema = z.enum(['IN_APP', 'EMAIL'])

export type NotificationTarget = z.infer<typeof NotificationTargetSchema>;

// File: HorseStatus.schema.ts

export const HorseStatusSchema = z.enum(['PRE_TRAINING', 'IN_TRAINING', 'REHAB', 'RETIRED', 'SOLD'])

export type HorseStatus = z.infer<typeof HorseStatusSchema>;

// File: HorseSex.schema.ts

export const HorseSexSchema = z.enum(['FILLY', 'COLT', 'MARE', 'GELDING', 'STALLION'])

export type HorseSex = z.infer<typeof HorseSexSchema>;

// File: RaceEntryStatus.schema.ts

export const RaceEntryStatusSchema = z.enum(['ENTERED', 'DECLARED', 'NON_RUNNER', 'RAN', 'DISQUALIFIED', 'VOID'])

export type RaceEntryStatus = z.infer<typeof RaceEntryStatusSchema>;

// File: VetCheckStatus.schema.ts

export const VetCheckStatusSchema = z.enum(['ALL_CLEAR', 'MONITORING', 'TREATMENT'])

export type VetCheckStatus = z.infer<typeof VetCheckStatusSchema>;

// File: TrainingLoad.schema.ts

export const TrainingLoadSchema = z.enum(['RESTING', 'LIGHT', 'BUILDING', 'FULL'])

export type TrainingLoad = z.infer<typeof TrainingLoadSchema>;

// File: DevicePlatform.schema.ts

export const DevicePlatformSchema = z.enum(['IOS', 'ANDROID'])

export type DevicePlatform = z.infer<typeof DevicePlatformSchema>;

// File: PushTriggerType.schema.ts

export const PushTriggerTypeSchema = z.enum(['HORSE_DECLARED', 'HORSE_NON_RUNNER', 'RACE_RESULT', 'TRAINER_POST', 'NEWS_POST', 'SYSTEM', 'CIRCLE_MENTION', 'CIRCLE_REPLY', 'CIRCLE_REACTION', 'CIRCLE_DM', 'CIRCLE_HORSE_DISCUSSION', 'HORSE_WELLBEING', 'HORSE_UPDATE', 'INSIDE_TRACK', 'EVENT_PUBLISHED', 'POLL', 'COMMUNITY_COMMENT'])

export type PushTriggerType = z.infer<typeof PushTriggerTypeSchema>;

// File: PushStatus.schema.ts

export const PushStatusSchema = z.enum(['QUEUED', 'SENT', 'FAILED'])

export type PushStatus = z.infer<typeof PushStatusSchema>;

// File: EventType.schema.ts

export const EventTypeSchema = z.enum(['RACE_DAY', 'STABLE_VISIT', 'SOCIAL', 'QA', 'OTHER'])

export type EventType = z.infer<typeof EventTypeSchema>;

// File: User.schema.ts

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  image: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
  username: z.string().nullish(),
  role: z.string().nullish(),
  banned: z.boolean().nullish(),
  banReason: z.string().nullish(),
  banExpires: z.date().nullish(),
  onboardingComplete: z.boolean(),
  paymentsCustomerId: z.string().nullish(),
  locale: z.string().nullish(),
  displayUsername: z.string().nullish(),
  twoFactorEnabled: z.boolean().nullish(),
  lastActiveOrganizationId: z.string().nullish(),
  pushEnabled: z.boolean().default(true),
  pushPreferences: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("{}"),
  emailPreferences: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("{}"),
  expertLabel: z.string().nullish(),
});

export type UserType = z.infer<typeof UserSchema>;


// File: Session.schema.ts

export const SessionSchema = z.object({
  id: z.string(),
  expiresAt: z.date(),
  ipAddress: z.string().nullish(),
  userAgent: z.string().nullish(),
  userId: z.string(),
  impersonatedBy: z.string().nullish(),
  activeOrganizationId: z.string().nullish(),
  token: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type SessionType = z.infer<typeof SessionSchema>;


// File: Account.schema.ts

export const AccountSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  providerId: z.string(),
  userId: z.string(),
  accessToken: z.string().nullish(),
  refreshToken: z.string().nullish(),
  idToken: z.string().nullish(),
  expiresAt: z.date().nullish(),
  password: z.string().nullish(),
  accessTokenExpiresAt: z.date().nullish(),
  refreshTokenExpiresAt: z.date().nullish(),
  scope: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type AccountType = z.infer<typeof AccountSchema>;


// File: Verification.schema.ts

export const VerificationSchema = z.object({
  id: z.string(),
  identifier: z.string(),
  value: z.string(),
  expiresAt: z.date(),
  createdAt: z.date().nullish(),
  updatedAt: z.date().nullish(),
});

export type VerificationType = z.infer<typeof VerificationSchema>;


// File: Passkey.schema.ts

export const PasskeySchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  publicKey: z.string(),
  userId: z.string(),
  credentialID: z.string(),
  counter: z.number().int(),
  deviceType: z.string(),
  backedUp: z.boolean(),
  transports: z.string().nullish(),
  aaguid: z.string().nullish(),
  createdAt: z.date().nullish(),
});

export type PasskeyType = z.infer<typeof PasskeySchema>;


// File: TwoFactor.schema.ts

export const TwoFactorSchema = z.object({
  id: z.string(),
  secret: z.string(),
  backupCodes: z.string(),
  userId: z.string(),
});

export type TwoFactorType = z.infer<typeof TwoFactorSchema>;


// File: Organization.schema.ts

export const OrganizationSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string().nullish(),
  logo: z.string().nullish(),
  createdAt: z.date(),
  metadata: z.string().nullish(),
  paymentsCustomerId: z.string().nullish(),
});

export type OrganizationType = z.infer<typeof OrganizationSchema>;


// File: Member.schema.ts

export const MemberSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  userId: z.string(),
  role: z.string(),
  createdAt: z.date(),
  circleMemberId: z.string().nullish(),
  circleProvisionedAt: z.date().nullish(),
  circleStatus: z.string().nullish(),
  circleRefreshToken: z.string().nullish(),
  circleProfileConfirmedAt: z.date().nullish(),
  circleAccessToken: z.string().nullish(),
  circleAccessTokenExpiresAt: z.date().nullish(),
  circleLastSeenNotificationId: z.string().nullish(),
  circleLastPolledAt: z.date().nullish(),
  inboxUnseenCount: z.number().int(),
  foundingMember: z.boolean(),
});

export type MemberType = z.infer<typeof MemberSchema>;


// File: Invitation.schema.ts

export const InvitationSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  email: z.string(),
  role: z.string().nullish(),
  status: z.string(),
  expiresAt: z.date(),
  inviterId: z.string(),
  createdAt: z.date(),
});

export type InvitationType = z.infer<typeof InvitationSchema>;


// File: Purchase.schema.ts

export const PurchaseSchema = z.object({
  id: z.string(),
  organizationId: z.string().nullish(),
  userId: z.string().nullish(),
  type: PurchaseTypeSchema,
  customerId: z.string(),
  subscriptionId: z.string().nullish(),
  priceId: z.string(),
  status: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PurchaseModel = z.infer<typeof PurchaseSchema>;

// File: Notification.schema.ts

export const NotificationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  type: NotificationTypeSchema,
  data: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("{}"),
  link: z.string().nullish(),
  read: z.boolean(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type NotificationModel = z.infer<typeof NotificationSchema>;

// File: UserNotificationPreference.schema.ts

export const UserNotificationPreferenceSchema = z.object({
  id: z.string(),
  userId: z.string(),
  type: NotificationTypeSchema,
  target: NotificationTargetSchema,
  createdAt: z.date(),
});

export type UserNotificationPreferenceType = z.infer<typeof UserNotificationPreferenceSchema>;


// File: Horse.schema.ts

export const HorseSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  slug: z.string(),
  name: z.string(),
  providerEntityId: z.string().nullish(),
  providerLastSync: z.date().nullish(),
  status: HorseStatusSchema.default("IN_TRAINING"),
  bio: z.string().nullish(),
  story: z.string().nullish(),
  trainerNotes: z.string().nullish(),
  photos: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("[]"),
  pedigree: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").nullish(),
  ownershipBlurb: z.string().nullish(),
  colour: z.string().nullish(),
  sex: HorseSexSchema.nullish(),
  foaledOn: z.date().nullish(),
  foaledPlace: z.string().nullish(),
  foaledCountry: z.string().nullish(),
  circleSpaceId: z.string().nullish(),
  circleSpaceStatus: z.string().nullish(),
  circleSpaceProvisionedAt: z.date().nullish(),
  circleSpaceVisibility: z.string().default("private").nullish(),
  inviteOnly: z.boolean(),
  trainerId: z.string().nullish(),
  sortOrder: z.number().int(),
  publishedAt: z.date().nullish(),
  publicProfileAt: z.date().nullish(),
  latestEntryId: z.string().nullish(),
  nextEntryId: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type HorseType = z.infer<typeof HorseSchema>;


// File: HorseFollow.schema.ts

export const HorseFollowSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  userId: z.string(),
  horseId: z.string(),
  createdAt: z.date(),
});

export type HorseFollowType = z.infer<typeof HorseFollowSchema>;


// File: Poll.schema.ts

export const PollSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  createdByUserId: z.string().nullish(),
  question: z.string(),
  scope: z.string().default("club"),
  circleSpaceId: z.string().nullish(),
  status: z.string().default("draft"),
  publishedAt: z.date().nullish(),
  closesAt: z.date().nullish(),
  closedAt: z.date().nullish(),
  notifiedAt: z.date().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PollType = z.infer<typeof PollSchema>;


// File: PollOption.schema.ts

export const PollOptionSchema = z.object({
  id: z.string(),
  pollId: z.string(),
  label: z.string(),
  sortOrder: z.number().int(),
});

export type PollOptionType = z.infer<typeof PollOptionSchema>;


// File: PollVote.schema.ts

export const PollVoteSchema = z.object({
  id: z.string(),
  pollId: z.string(),
  optionId: z.string(),
  userId: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PollVoteType = z.infer<typeof PollVoteSchema>;


// File: PartnerOffer.schema.ts

export const PartnerOfferSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  title: z.string(),
  partnerName: z.string(),
  category: z.string(),
  description: z.string(),
  imageUrl: z.string().nullish(),
  discountCode: z.string().nullish(),
  redeemUrl: z.string().nullish(),
  howToRedeem: z.string().nullish(),
  validUntil: z.date().nullish(),
  active: z.boolean().default(true),
  sortOrder: z.number().int(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PartnerOfferType = z.infer<typeof PartnerOfferSchema>;


// File: CharityConfig.schema.ts

export const CharityConfigSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  charityName: z.string(),
  description: z.string(),
  logoUrl: z.string().nullish(),
  websiteUrl: z.string().nullish(),
  percentage: z.instanceof(Prisma.Decimal, {
  message: "Field 'percentage' must be a Decimal. Location: ['Models', 'CharityConfig']",
}),
  startDate: z.date(),
  endedAt: z.date().nullish(),
  goalCents: z.number().int().nullish(),
  manualOverrideCents: z.number().int().nullish(),
  pollId: z.string().nullish(),
  stripeRevenueCents: z.number().int(),
  revenueSyncedAt: z.date().nullish(),
  currency: z.string().default("EUR"),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CharityConfigType = z.infer<typeof CharityConfigSchema>;


// File: Charity.schema.ts

export const CharitySchema = z.object({
  id: z.string(),
  charityConfigId: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  url: z.string().nullish(),
  logoUrl: z.string().nullish(),
  sortOrder: z.number().int(),
  active: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CharityType = z.infer<typeof CharitySchema>;


// File: Trainer.schema.ts

export const TrainerSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  name: z.string(),
  location: z.string().nullish(),
  meta: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").nullish(),
  userId: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type TrainerType = z.infer<typeof TrainerSchema>;


// File: Jockey.schema.ts

export const JockeySchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  name: z.string(),
  meta: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type JockeyType = z.infer<typeof JockeySchema>;


// File: Course.schema.ts

export const CourseSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  name: z.string(),
  country: z.string().nullish(),
  surface: z.string().nullish(),
  createdAt: z.date(),
});

export type CourseType = z.infer<typeof CourseSchema>;


// File: Meeting.schema.ts

export const MeetingSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  courseId: z.string(),
  date: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type MeetingType = z.infer<typeof MeetingSchema>;


// File: Race.schema.ts

export const RaceSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  meetingId: z.string(),
  postTime: z.date(),
  name: z.string().nullish(),
  raceType: z.string().nullish(),
  distanceFurlongs: z.number().int().nullish(),
  className: z.string().nullish(),
  prizeMoney: z.number().int().nullish(),
  goingDescription: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type RaceType = z.infer<typeof RaceSchema>;


// File: RaceEntry.schema.ts

export const RaceEntrySchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  providerEntityId: z.string().nullish(),
  horseId: z.string(),
  raceId: z.string(),
  status: RaceEntryStatusSchema,
  draw: z.number().int().nullish(),
  weightLbs: z.number().int().nullish(),
  jockeyId: z.string().nullish(),
  trainerId: z.string().nullish(),
  finishingPosition: z.number().int().nullish(),
  outcomeCode: z.string().nullish(),
  beatenLengths: z.instanceof(Prisma.Decimal, {
  message: "Field 'beatenLengths' must be a Decimal. Location: ['Models', 'RaceEntry']",
}).nullish(),
  ratingAchieved: z.number().int().nullish(),
  timeformComment: z.string().nullish(),
  performanceRating: z.number().int().nullish(),
  starRating: z.number().int().nullish(),
  fieldSize: z.number().int().nullish(),
  replayUrl: z.string().nullish(),
  notifiedStates: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("[]"),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type RaceEntryType = z.infer<typeof RaceEntrySchema>;


// File: HorseWellbeing.schema.ts

export const HorseWellbeingSchema = z.object({
  id: z.string(),
  horseId: z.string(),
  vetCheckStatus: VetCheckStatusSchema.nullish(),
  vetCheckedAt: z.date().nullish(),
  trainingLoad: TrainingLoadSchema.nullish(),
  retirementPlan: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type HorseWellbeingType = z.infer<typeof HorseWellbeingSchema>;


// File: NewsPost.schema.ts

export const NewsPostSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().nullish(),
  featuredImageUrl: z.string().nullish(),
  category: z.string().nullish(),
  contentJson: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10"),
  contentHtml: z.string(),
  publishedAt: z.date().nullish(),
  notifyMembersOnPublish: z.boolean(),
  notificationSentAt: z.date().nullish(),
  authorUserId: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type NewsPostType = z.infer<typeof NewsPostSchema>;


// File: MemberPost.schema.ts

export const MemberPostSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  authorUserId: z.string().nullish(),
  audienceType: z.string(),
  horseId: z.string().nullish(),
  updateType: z.string().nullish(),
  title: z.string(),
  bodyJson: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").default("{}"),
  bodyHtml: z.string().nullish(),
  videoUrl: z.string().nullish(),
  status: z.string().default("draft"),
  circleSpaceId: z.string().nullish(),
  circlePostId: z.string().nullish(),
  publishedAt: z.date().nullish(),
  publishError: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type MemberPostType = z.infer<typeof MemberPostSchema>;


// File: PushToken.schema.ts

export const PushTokenSchema = z.object({
  id: z.string(),
  userId: z.string(),
  expoPushToken: z.string(),
  deviceLabel: z.string().nullish(),
  platform: DevicePlatformSchema,
  lastSeenAt: z.date(),
  createdAt: z.date(),
});

export type PushTokenType = z.infer<typeof PushTokenSchema>;


// File: PushLog.schema.ts

export const PushLogSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  userId: z.string().nullish(),
  expoPushToken: z.string().nullish(),
  title: z.string(),
  body: z.string(),
  data: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").nullish(),
  triggerType: PushTriggerTypeSchema,
  triggerRefId: z.string().nullish(),
  status: PushStatusSchema.default("QUEUED"),
  error: z.string().nullish(),
  sentAt: z.date().nullish(),
  createdAt: z.date(),
});

export type PushLogType = z.infer<typeof PushLogSchema>;


// File: StripeEventLog.schema.ts

export const StripeEventLogSchema = z.object({
  id: z.string(),
  type: z.string(),
  processedAt: z.date(),
  completedAt: z.date().nullish(),
});

export type StripeEventLogType = z.infer<typeof StripeEventLogSchema>;


// File: CommunityPost.schema.ts

export const CommunityPostSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  memberId: z.string(),
  circlePostId: z.string(),
  circleSpaceId: z.string(),
  title: z.string().nullish(),
  excerpt: z.string(),
  hasImage: z.boolean(),
  createdAt: z.date(),
  deletedAt: z.date().nullish(),
  deletedBy: z.string().nullish(),
});

export type CommunityPostType = z.infer<typeof CommunityPostSchema>;


// File: InboxItem.schema.ts

export const InboxItemSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  userId: z.string(),
  kind: z.string(),
  groupKey: z.string(),
  title: z.string(),
  body: z.string(),
  imageUrl: z.string().nullish(),
  actorUserId: z.string().nullish(),
  actorName: z.string().nullish(),
  actorCount: z.number().int().default(1),
  data: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10"),
  refId: z.string().nullish(),
  readAt: z.date().nullish(),
  lastPushedAt: z.date().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type InboxItemType = z.infer<typeof InboxItemSchema>;


// File: ModerationFlag.schema.ts

export const ModerationFlagSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  source: z.string(),
  surface: z.string(),
  memberId: z.string(),
  targetPostId: z.string().nullish(),
  targetCommentId: z.string().nullish(),
  targetSpaceId: z.string().nullish(),
  targetAuthorName: z.string().nullish(),
  contentExcerpt: z.string(),
  matchedTerms: z.array(z.string()),
  reason: z.string().nullish(),
  note: z.string().nullish(),
  status: z.string().default("open"),
  resolvedAt: z.date().nullish(),
  resolvedByUserId: z.string().nullish(),
  createdAt: z.date(),
});

export type ModerationFlagType = z.infer<typeof ModerationFlagSchema>;


// File: WaitlistSignup.schema.ts

export const WaitlistSignupSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  email: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  status: z.string().default("subscribed"),
  source: z.string().nullish(),
  consentVersion: z.string(),
  consentedAt: z.date(),
  unsubscribeToken: z.string(),
  unsubscribedAt: z.date().nullish(),
  launchEmailSentAt: z.date().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type WaitlistSignupType = z.infer<typeof WaitlistSignupSchema>;


// File: LegalAcceptance.schema.ts

export const LegalAcceptanceSchema = z.object({
  id: z.string(),
  userId: z.string(),
  organizationId: z.string(),
  document: z.string(),
  version: z.string(),
  source: z.string(),
  acceptedAt: z.date(),
});

export type LegalAcceptanceType = z.infer<typeof LegalAcceptanceSchema>;


// File: ClubEventMeta.schema.ts

export const ClubEventMetaSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  circleEventId: z.string(),
  type: EventTypeSchema.default("OTHER"),
  startsAt: z.date().nullish(),
  questionsPostId: z.string().nullish(),
  questionsSpaceId: z.string().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ClubEventMetaType = z.infer<typeof ClubEventMetaSchema>;


// File: PostAttribution.schema.ts

export const PostAttributionSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  circlePostId: z.string(),
  trainerId: z.string(),
  createdAt: z.date(),
});

export type PostAttributionType = z.infer<typeof PostAttributionSchema>;


// File: CommentAttribution.schema.ts

export const CommentAttributionSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  circleCommentId: z.string(),
  trainerId: z.string(),
  createdAt: z.date(),
});

export type CommentAttributionType = z.infer<typeof CommentAttributionSchema>;


// File: PinnedAnswer.schema.ts

export const PinnedAnswerSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  circlePostId: z.string(),
  circleCommentId: z.string(),
  pinnedByUserId: z.string(),
  pinnedAt: z.date(),
});

export type PinnedAnswerType = z.infer<typeof PinnedAnswerSchema>;


// File: InsideTrackMeta.schema.ts

export const InsideTrackMetaSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  circlePostId: z.string(),
  videoDurationSeconds: z.number().int().nullish(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type InsideTrackMetaType = z.infer<typeof InsideTrackMetaSchema>;


// File: SeedLedger.schema.ts

export const SeedLedgerSchema = z.object({
  id: z.string(),
  kind: z.string(),
  externalId: z.string(),
  meta: z.unknown().refine((val) => { const getDepth = (obj: unknown, depth: number = 0): number => { if (depth > 10) return depth; if (obj === null || typeof obj !== 'object') return depth; const values = Object.values(obj as Record<string, unknown>); if (values.length === 0) return depth; return Math.max(...values.map(v => getDepth(v, depth + 1))); }; return getDepth(val) <= 10; }, "JSON nesting depth exceeds maximum of 10").nullish(),
  createdAt: z.date(),
});

export type SeedLedgerType = z.infer<typeof SeedLedgerSchema>;

