import { describe, expect, it } from 'vitest';
import { novaPostTrackingUrl } from '@/config/novaPost';

describe('novaPostTrackingUrl', () => {
	it('opens the tracking page in the site language', () => {
		expect(novaPostTrackingUrl('SHMD7952188063', 'ro')).toBe(
			'https://novapost.com/ro-md/tracking/SHMD7952188063',
		);
		expect(novaPostTrackingUrl('SHMD7952188063', 'ru')).toBe(
			'https://novapost.com/ru-md/tracking/SHMD7952188063',
		);
	});
});
