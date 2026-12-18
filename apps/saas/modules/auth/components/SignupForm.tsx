"use client";

import { useAuthErrorMessages } from "@auth/hooks/errors-messages";
import { useSession } from "@auth/hooks/use-session";
import { sessionQueryKey } from "@auth/lib/api";
import { config } from "@config";
import { zodResolver } from "@hookform/resolvers/zod";
import { OrganizationInvitationAlert } from "@organizations/components/OrganizationInvitationAlert";
import {
	type MembershipInterval,
	MembershipIntervalPicker,
} from "@payments/components/MembershipIntervalPicker";
import { startMembershipCheckout } from "@payments/lib/start-membership-checkout";
import { authClient } from "@repo/auth/client";
import { config as authConfig } from "@repo/auth/config";
import { Alert, AlertDescription, AlertTitle } from "@repo/ui/components/alert";
import { Button } from "@repo/ui/components/button";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@repo/ui/components/form";
import { Input } from "@repo/ui/components/input";
import { CURRENT_TERMS_VERSION, type MembershipCurrency, passwordSchema } from "@repo/utils";
import { PasswordInput } from "@shared/components/PasswordInput";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangleIcon, ArrowRightIcon, MailboxIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { withQuery } from "ufo";
import { z } from "zod";

import { type OAuthProvider, oAuthProviders } from "../constants/oauth-providers";
import { suggestEmail } from "../lib/email-typo";
import { Over18Checkbox } from "./Over18Checkbox";
import { SocialSigninButton } from "./SocialSigninButton";
import { TermsCheckbox } from "./TermsCheckbox";

function createFormSchema(termsRequiredMessage: string, over18RequiredMessage: string) {
	return z.object({
		email: z.email(),
		name: z.string().min(1),
		password: passwordSchema,
		// S12-10 A2: required, unticked by default.
		confirmOver18: z.literal(true, { error: over18RequiredMessage }),
		acceptTerms: z.literal(true, { error: termsRequiredMessage }),
	});
}

export function SignupForm({
	prefillEmail,
	organizationId,
	initialCurrency = "EUR",
}: {
	prefillEmail?: string;
	organizationId?: string;
	initialCurrency?: MembershipCurrency;
}) {
	const t = useTranslations();
	const router = useRouter();
	const { user, loaded: sessionLoaded } = useSession();
	const { getAuthErrorMessage } = useAuthErrorMessages();
	const searchParams = useSearchParams();
	const queryClient = useQueryClient();

	const invitationId = searchParams.get("invitationId");
	const email = searchParams.get("email");
	const redirectTo = searchParams.get("redirectTo");
	// S17-11: the marketing site can pre-select annual with ?interval=year.
	const [interval, setInterval] = useState<MembershipInterval>(
		searchParams.get("interval") === "year" ? "year" : "month",
	);

	// Detected on the server (?currency= or country); the € / £ switch overrides it.
	const [currency, setCurrency] = useState<MembershipCurrency>(initialCurrency);

	const formSchema = useMemo(
		() => createFormSchema(t("legal.termsRequired"), t("legal.over18Required")),
		[t],
	);
	const [awaitingVerification, setAwaitingVerification] = useState(false);
	// Keeps the button loading after checkout starts, until the browser navigates away.
	const [redirecting, setRedirecting] = useState(false);

	const form = useForm({
		resolver: zodResolver(formSchema),
		values: {
			name: "",
			email: prefillEmail ?? email ?? "",
			password: "",
			// Unticked by default; the literal(true) schemas make them required.
			confirmOver18: false as unknown as true,
			acceptTerms: false as unknown as true,
		},
	});

	const emailSuggestion = suggestEmail(form.watch("email"));

	const redirectPath = invitationId
		? `/organization-invitation/${invitationId}`
		: (redirectTo ?? config.redirectAfterSignIn);

	// Already signed in: say so instead of silently redirecting (which looked like a bug).
	// isSubmitted: a fresh sign-up creates a session and navigates on its own.
	const alreadySignedIn = sessionLoaded && !!user && !form.formState.isSubmitted;

	const onLogout = async () => {
		await authClient.signOut();
		window.location.reload();
	};

	// Stripe Checkout has no cancel_url, so Back is the way out. A bfcache restore
	// keeps the filled form, and resubmitting would fail
	// with "user already exists": reset and send a signed-in user to /subscribe.
	// The session query cache is not refreshed by signUp.email, so also track it here.
	const signedUpRef = useRef(false);
	const userRef = useRef(user);
	userRef.current = user;
	const intervalRef = useRef(interval);
	intervalRef.current = interval;
	const currencyRef = useRef(currency);
	currencyRef.current = currency;
	useEffect(() => {
		const onPageShow = (event: PageTransitionEvent) => {
			if (!event.persisted) return;
			setRedirecting(false);
			if (signedUpRef.current || userRef.current)
				router.replace(
					`/subscribe?interval=${intervalRef.current}&currency=${currencyRef.current}`,
				);
		};
		window.addEventListener("pageshow", onPageShow);
		return () => window.removeEventListener("pageshow", onPageShow);
	}, [router]);

	const onSubmit = form.handleSubmit(async ({ email, password, name }) => {
		try {
			// Extra body field read by the server-side sign-up hook, which rejects
			// the request without it and records the acceptance. Not in the client's
			// inferred body type, so build it outside the literal.
			const body = {
				email,
				password,
				name,
				callbackURL: redirectPath,
				acceptedTermsVersion: CURRENT_TERMS_VERSION,
				confirmedOver18: true,
			};
			const { data, error } = await authClient.signUp.email(body);

			if (error) {
				throw error;
			}

			// S17-10: sign-up normally leaves a session. No token means the server
			// still requires verification: show the verify-email notice. The terms
			// acceptance was already recorded server side (source "web_signup").
			if (!data?.token) {
				setAwaitingVerification(true);
				return;
			}

			signedUpRef.current = true;
			await queryClient.invalidateQueries({ queryKey: sessionQueryKey });

			if (invitationId) {
				const { error } = await authClient.organization.acceptInvitation({
					invitationId,
				});

				if (error) {
					// The account exists and is signed in; the invitation page retries.
					router.push(`/organization-invitation/${invitationId}`);
					return;
				}
				router.push(config.redirectAfterSignIn);
				return;
			}

			if (organizationId) {
				try {
					const url = await startMembershipCheckout(organizationId, interval, currency);
					setRedirecting(true);
					window.location.href = url;
				} catch {
					// CONFLICT / pre-launch gate / network: /subscribe shows the right notice.
					router.push(`/subscribe?interval=${interval}&currency=${currency}`);
				}
				return;
			}

			router.push(redirectPath);
		} catch (e) {
			form.setError("root", {
				message: getAuthErrorMessage(
					e && typeof e === "object" && "code" in e ? (e.code as string) : undefined,
				),
			});
		}
	});

	return (
		<div>
			<h1 className="type-display-md">{t("auth.signup.title")}</h1>
			<p className="mt-1 mb-6 text-muted-foreground">{t("auth.signup.message")}</p>

			{alreadySignedIn ? (
				<div className="gap-4 flex flex-col items-stretch">
					<Alert variant="info">
						<AlertTitle>
							{t("auth.signup.alreadySignedIn.title", { email: user.email })}
						</AlertTitle>
						<AlertDescription>
							{t("auth.signup.alreadySignedIn.message")}
						</AlertDescription>
					</Alert>
					<Button variant="primary" onClick={() => router.push(redirectPath)}>
						{t("auth.signup.alreadySignedIn.continue")}
					</Button>
					<Button variant="secondary" onClick={onLogout}>
						{t("auth.signup.alreadySignedIn.signOut")}
					</Button>
				</div>
			) : awaitingVerification ? (
				<Alert variant="success">
					<MailboxIcon />
					<AlertTitle>{t("auth.signup.hints.verifyEmail")}</AlertTitle>
				</Alert>
			) : (
				<>
					{invitationId && <OrganizationInvitationAlert className="mb-6" />}

					<Form {...form}>
						<form className="gap-4 flex flex-col items-stretch" onSubmit={onSubmit}>
							{form.formState.isSubmitted && form.formState.errors.root && (
								<Alert variant="error">
									<AlertTriangleIcon />
									<AlertDescription>
										{form.formState.errors.root.message}
									</AlertDescription>
								</Alert>
							)}

							<FormField
								control={form.control}
								name="name"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("auth.signup.name")}</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name="email"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("auth.signup.email")}</FormLabel>
										<FormControl>
											<Input
												{...field}
												autoComplete="email"
												readOnly={!!prefillEmail}
											/>
										</FormControl>
										{emailSuggestion && !prefillEmail && (
											<button
												type="button"
												className="text-sm text-primary underline underline-offset-2"
												onClick={() =>
													form.setValue("email", emailSuggestion, {
														shouldValidate: true,
													})
												}
											>
												{t("auth.signup.didYouMean", {
													email: emailSuggestion,
												})}
											</button>
										)}
										<FormMessage />
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name="password"
								render={({ field }) => (
									<FormItem>
										<FormLabel>{t("auth.signup.password")}</FormLabel>
										<FormControl>
											<PasswordInput
												autoComplete="new-password"
												showGenerateButton
												showPasswordCriteria
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>

							{organizationId && !invitationId && (
								<MembershipIntervalPicker
									value={interval}
									onChange={setInterval}
									currency={currency}
									onCurrencyChange={setCurrency}
								/>
							)}

							<FormField
								control={form.control}
								name="confirmOver18"
								render={({ field }) => <Over18Checkbox field={field} />}
							/>

							<FormField
								control={form.control}
								name="acceptTerms"
								render={({ field }) => <TermsCheckbox field={field} />}
							/>

							<Button
								variant="primary"
								loading={form.formState.isSubmitting || redirecting}
							>
								{t("auth.signup.submit")}
							</Button>
						</form>
					</Form>

					{authConfig.enableSignup && authConfig.enableSocialLogin && (
						<>
							<div className="my-6 h-4 relative">
								<hr className="top-2 relative" />
								<p className="top-0 h-4 px-2 font-medium text-sm leading-tight absolute left-1/2 mx-auto inline-block -translate-x-1/2 bg-card text-center text-muted-foreground">
									{t("auth.login.continueWith")}
								</p>
							</div>

							<div className="gap-2 sm:grid-cols-2 grid grid-cols-1 items-stretch">
								{Object.keys(oAuthProviders).map((providerId) => (
									<SocialSigninButton
										key={providerId}
										provider={providerId as OAuthProvider}
									/>
								))}
							</div>
						</>
					)}
				</>
			)}

			<div className="mt-6 text-sm text-center">
				<span className="text-muted-foreground">
					{t("auth.signup.alreadyHaveAccount")}{" "}
				</span>
				<Link href={withQuery("/login", Object.fromEntries(searchParams.entries()))}>
					{t("auth.signup.signIn")}
					<ArrowRightIcon className="ml-1 size-4 inline align-middle" />
				</Link>
			</div>
		</div>
	);
}
