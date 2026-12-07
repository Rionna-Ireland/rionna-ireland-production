const DOMAINS = [
	"gmail.com",
	"hotmail.com",
	"outlook.com",
	"icloud.com",
	"yahoo.com",
	"eircom.net",
];

// Real providers within edit distance 2 of a listed domain.
const REAL_DOMAINS = new Set([
	"mail.com",
	"email.com",
	"ymail.com",
	"gmx.com",
	"aol.com",
	"yahoo.ca",
	"yahoo.de",
	"yahoo.fr",
	"yahoo.it",
	"yahoo.es",
	"yahoo.ie",
]);

function distance(a: string, b: string): number {
	let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
	for (let i = 1; i <= a.length; i++) {
		const row = [i];
		for (let j = 1; j <= b.length; j++) {
			row[j] = Math.min(
				prev[j] + 1,
				row[j - 1] + 1,
				prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
			);
		}
		prev = row;
	}
	return prev[b.length];
}

/** Returns the address with a likely-mistyped common domain corrected, or null. */
export function suggestEmail(email: string): string | null {
	const trimmed = email.trim();
	const at = trimmed.lastIndexOf("@");
	if (at < 1) return null;
	const domain = trimmed.slice(at + 1).toLowerCase();
	if (domain.length < 5 || DOMAINS.includes(domain) || REAL_DOMAINS.has(domain)) return null;

	let best: string | null = null;
	let bestDistance = 3;
	for (const candidate of DOMAINS) {
		const d = distance(domain, candidate);
		if (d < bestDistance) {
			best = candidate;
			bestDistance = d;
		}
	}
	return best && `${trimmed.slice(0, at)}@${best}`;
}
