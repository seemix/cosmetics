/**
 * Public tracking page of Nova Post Moldova for a shipment number.
 * The site has `/<lang>-md/tracking/`; the number as the last path segment is how the page is opened
 * for one shipment (not confirmed by Nova Post documentation; check it on a real number).
 */
export function novaPostTrackingUrl(ttn: string, locale: string): string {
	const lang = locale === 'ro' ? 'ro' : 'ru';
	return `https://novapost.com/${lang}-md/tracking/${encodeURIComponent(ttn)}`;
}
