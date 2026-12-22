import {
	Body,
	Container,
	Head,
	Heading,
	Html,
	Img,
	Link,
	Preview,
	Section,
	Tailwind,
	Text,
} from "@react-email/components";
import { getBaseUrl } from "@repo/utils";
import React, { type PropsWithChildren, type ReactNode } from "react";

const HELP_EMAIL = "admin@rionna.com";

// `@media screen` hides the web fonts from Outlook, which would otherwise fall back to Times.
function fontFaces(baseUrl: string) {
	const face = (family: string, file: string, weight: string) =>
		`@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;src:url(${baseUrl}/fonts/${file}.woff2) format('woff2');}`;
	return `@media screen{${face("PP Eiko", "PPEiko-Medium", "500")}${face("Plus Jakarta Sans", "PlusJakartaSans-Variable", "200 800")}}`;
}

export default function Wrapper({
	preview,
	headline,
	footer,
	needHelp,
	children,
}: PropsWithChildren<{
	/** Inbox preview line, shown after the subject. */
	preview: string;
	headline: string;
	/** Why the person got this email. */
	footer: ReactNode;
	needHelp: string;
}>) {
	const baseUrl = getBaseUrl(process.env.NEXT_PUBLIC_SAAS_URL, 3000);

	return (
		<Tailwind
			config={{
				theme: {
					extend: {
						// Design V2 (tooling/tailwind/v2.css). Email clients can't read CSS variables.
						colors: {
							ink: "#172741",
							"ink-variant": "#4e5a74",
							paper: "#fbfaf7",
							outline: "#dcdee2",
						},
						fontFamily: {
							display: ["'PP Eiko'", "Georgia", "serif"],
							sans: ["'Plus Jakarta Sans'", "Arial", "sans-serif"],
						},
					},
				},
			}}
		>
			<Html lang="en">
				<Head>
					<meta name="color-scheme" content="light only" />
					<meta name="supported-color-schemes" content="light only" />
					<style dangerouslySetInnerHTML={{ __html: fontFaces(baseUrl) }} />
				</Head>
				<Body className="m-0 bg-paper text-ink font-sans">
					<Preview>{preview}</Preview>
					<Section className="bg-paper px-[16px] py-[24px]">
						<Container className="mx-auto w-full max-w-[600px]">
							{/* Sent emails keep loading these files: never rename or delete public/email/*. */}
							<Section className="bg-ink rounded-t-[8px] text-center">
								<Img
									src={`${baseUrl}/email/logo.png`}
									alt="Rionna"
									width="164"
									height="26"
									className="text-white mx-auto my-[28px] font-display text-[24px]"
								/>
								<Img
									src={`${baseUrl}/email/pattern.png`}
									alt=""
									width="600"
									className="block h-auto w-full"
								/>
							</Section>
							<Section className="bg-white rounded-b-[8px] px-[24px] pt-[32px] pb-[36px]">
								<Heading className="font-medium text-ink mt-0 mb-[16px] font-display text-[32px] leading-[36px]">
									{headline}
								</Heading>
								{children}
							</Section>
							<Section className="px-[24px] pt-[20px]">
								<Text className="m-0 text-ink-variant font-sans text-[12px] leading-[18px]">
									{footer}
								</Text>
								<Text className="mb-0 text-ink-variant mt-[8px] font-sans text-[12px] leading-[18px]">
									{needHelp}{" "}
									<Link
										href={`mailto:${HELP_EMAIL}`}
										className="text-ink-variant underline"
									>
										{HELP_EMAIL}
									</Link>
								</Text>
							</Section>
						</Container>
					</Section>
				</Body>
			</Html>
		</Tailwind>
	);
}
