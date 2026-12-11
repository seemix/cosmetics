import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { novaPostTrackingUrl } from '@/config/novaPost';
import { getShipmentRefreshError } from '@/lib/api/shipment';

function axiosError(status: number, data: unknown) {
	return new AxiosError('failed', String(status), undefined, undefined, {
		status,
		data,
		statusText: '',
		headers: {},
		config: { headers: new AxiosHeaders() },
	});
}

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

describe('getShipmentRefreshError', () => {
	it('tells the refresh errors apart by status and code', () => {
		expect(
			getShipmentRefreshError(axiosError(401, { code: 'UNAUTHORIZED' })),
		).toEqual({ kind: 'unauthorized' });
		expect(
			getShipmentRefreshError(axiosError(409, { code: 'NO_TTN' })),
		).toEqual({ kind: 'noTtn' });
		expect(
			getShipmentRefreshError(
				axiosError(502, { code: 'NOVA_POST_UNAVAILABLE' }),
			),
		).toEqual({ kind: 'unavailable' });
		expect(
			getShipmentRefreshError(axiosError(404, { code: 'ORDER_NOT_FOUND' })),
		).toEqual({ kind: 'other' });
		expect(getShipmentRefreshError(new Error('x'))).toEqual({ kind: 'other' });
	});

	it('keeps the saved shipment of an unknown number', () => {
		const shipment = { ttn: 'SHMD1', statusText: null };
		expect(
			getShipmentRefreshError(
				axiosError(404, { code: 'SHIPMENT_NOT_FOUND', shipment }),
			),
		).toEqual({ kind: 'notFoundYet', shipment });
	});
});
