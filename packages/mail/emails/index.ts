import { ChangeEmail } from "./ChangeEmail";
import { EmailVerification } from "./EmailVerification";
import { ForgotPassword } from "./ForgotPassword";
import { NewsNotification } from "./NewsNotification";
import { Notification } from "./Notification";
import { OrganizationInvitation } from "./OrganizationInvitation";
import { WelcomeMember } from "./WelcomeMember";

export const mailTemplates = {
	changeEmail: ChangeEmail,
	emailVerification: EmailVerification,
	forgotPassword: ForgotPassword,
	newsNotification: NewsNotification,
	notification: Notification,
	organizationInvitation: OrganizationInvitation,
	welcomeMember: WelcomeMember,
} as const;
