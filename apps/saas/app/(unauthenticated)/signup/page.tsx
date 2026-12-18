import { SignupForm } from "@auth/components/SignupForm";
import { getInvitation } from "@auth/lib/server";
import { getRequestCurrency } from "@payments/lib/request-currency";
import { config } from "@repo/auth/config";
import { db } from "@repo/database";
import { hasPreviewAccessFromHeaders } from "@repo/utils";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { withQuery } from "ufo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata() {
	const t = await getTranslations("auth.signup");

	return {
		title: t("title"),
	};
}
export default async function SignupPage({
	searchParams,
}: {
	searchParams: Promise<{
		[key: string]: string | string[] | undefined;
		invitationId?: string;
	}>;
}) {
	const params = await searchParams;
	const { invitationId } = params;

	const open = config.enableSignup || (await hasPreviewAccessFromHeaders(await headers()));

	if (!(open || invitationId)) {
		redirect(withQuery("/login", params));
	}

	if (invitationId) {
		const invitation = await getInvitation(invitationId);

		if (
			!invitation ||
			invitation.status !== "pending" ||
			invitation.expiresAt.getTime() < Date.now()
		) {
			redirect(withQuery("/login", params));
		}

		return <SignupForm prefillEmail={invitation.email} />;
	}

	// Same single-club lookup as /subscribe.
	const organizationId = (await db.organization.findFirst({ select: { id: true } }))?.id;

	return (
		<SignupForm
			organizationId={organizationId}
			initialCurrency={await getRequestCurrency(params.currency)}
		/>
	);
}
