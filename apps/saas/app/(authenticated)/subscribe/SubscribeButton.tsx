"use client";

import { startMembershipCheckout } from "@payments/lib/start-membership-checkout";
import { Button } from "@repo/ui/components/button";
import { ArrowRightIcon } from "lucide-react";
import { useState } from "react";

export function SubscribeButton({ organizationId }: { organizationId: string }) {
	const [loading, setLoading] = useState(false);

	const handleSubscribe = async () => {
		setLoading(true);

		try {
			window.location.href = await startMembershipCheckout(organizationId);
		} catch {
			setLoading(false);
		}
	};

	return (
		<Button className="w-full" variant="primary" onClick={handleSubscribe} loading={loading}>
			Subscribe
			<ArrowRightIcon className="ml-2 size-4" />
		</Button>
	);
}
