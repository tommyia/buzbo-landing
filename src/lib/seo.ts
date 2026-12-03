export const SITE_NAME = 'Buzbo';

export const DEFAULT_KEYWORDS =
	'Buzbo, professional networking, skills-based networking, hiring, career, CV, job search, Netherlands, waitlist, professional community';

/** When the home page's copy last changed. Bump it with a copy change: it is the page's
 *  dateModified (JSON-LD) and its lastmod in /sitemap.xml, which search and AI crawlers
 *  read as freshness. */
export const HOME_UPDATED = '2026-12-01';

export const PAGE_SEO = {
	home: {
		title: 'Buzbo: the best opportunities happen between people',
		description:
			'Buzbo connects professionals and the companies that hire them on who they are: their values, drive and how they work. In the app and at Buzbo events.',
		keywords: DEFAULT_KEYWORDS,
		image: '/hero-bg.png',
	},
	blog: {
		title: 'Blog',
		description: 'Stories, updates, and insights from the Buzbo team on networking, careers, and showing up as yourself.',
		keywords: `${DEFAULT_KEYWORDS}, blog, career advice, professional insights`,
		image: '/blog-banner.png',
	},
	events: {
		title: 'Events',
		description:
			'Buzbo networking evenings across the Netherlands. Three introductions matched in advance, so you meet the people you should meet.',
		keywords: `${DEFAULT_KEYWORDS}, events, networking events, meetups`,
		image: '/blog-banner.png',
	},
	faq: {
		title: 'FAQ — Buzbo',
		description: 'Common questions about Buzbo, the skills-based professional networking platform.',
		keywords: `${DEFAULT_KEYWORDS}, FAQ, help`,
	},
	privacy: {
		title: 'Privacy Policy — Buzbo',
		description: 'Read the Buzbo Privacy Policy: what personal data we collect, why we use it, and your rights.',
		keywords: 'Buzbo, privacy policy, personal data, GDPR',
	},
	terms: {
		title: 'Terms & Conditions — Buzbo',
		description: 'Read the Buzbo Terms & Conditions for using the app, website, and related services.',
		keywords: 'Buzbo, terms and conditions, terms of use',
	},
	community: {
		title: 'Community & Safety Guidelines - Buzbo',
		description: 'How we expect people to behave on Buzbo, and how reporting, blocking and enforcement work.',
		keywords: 'Buzbo, community guidelines, safety, reporting, blocking',
	},
	eventTerms: {
		title: 'Event Terms - Buzbo',
		description: 'The terms for Buzbo events: tickets, refunds, transfers, conduct and photography.',
		keywords: 'Buzbo, event terms, tickets, refunds',
	},
	childSafety: {
		title: 'Child Safety Standards — Buzbo',
		description:
			'Buzbo\'s published standards against child sexual abuse and exploitation, and how to report a concern.',
		keywords: 'Buzbo, child safety, CSAE, CSAM, reporting',
	},
} as const;
