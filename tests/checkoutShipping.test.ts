import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import type { CheckoutFormData } from '@/components/CheckoutForm/checkoutSchema';
import {
	buildOrderShipping,
	emptyShipping,
	prefillShipping,
	shippingFieldOf,
} from '@/components/CheckoutForm/checkoutShipping';
import { getShippingIssue } from '@/lib/api/errors';

const profile = { name: 'Ion', surname: 'Popescu', phone: '61033551' };
const settlement = { ref: '175133', name: 'Chișinău', region: 'Chișinău' };
const division = {
	ref: '1835000',
	number: '2001/1',
	name: 'Oficiu nr.1',
	category: 'CargoBranch' as const,
	address: 'str. Test 1',
};

const form: CheckoutFormData = {
	email: ' ion@example.test ',
	...emptyShipping,
	deliveryMethod: 'novapost',
	firstName: 'Ion',
	lastName: 'Popescu',
	phone: '60000001',
	settlement,
	division,
	street: 'left over',
	saveAddress: true,
	paymentType: 'cash',
};

function axiosError(status: number, data: unknown) {
	return new AxiosError('failed', String(status), undefined, undefined, {
		status,
		data,
		statusText: '',
		headers: {},
		config: { headers: new AxiosHeaders() },
	});
}

describe('prefillShipping', () => {
	it('selects a saved address and keeps the profile as the recipient', () => {
		expect(
			prefillShipping(
				{ addressId: 'a1', address: { id: 'a1' } as never },
				profile,
			),
		).toMatchObject({
			deliveryMethod: 'novapost',
			addressId: 'a1',
			firstName: 'Ion',
			lastName: 'Popescu',
			phone: '61033551',
		});
	});

	it('fills a new address from the snapshot of the last order', () => {
		expect(
			prefillShipping(
				{
					addressId: null,
					address: {
						name: 'Ana Maria Rusu',
						phone: '+37360000002',
						deliveryMethod: 'novapost',
						deliveryType: 'warehouse',
						settlementRef: '175133',
						settlementName: 'Chișinău',
						settlementRegion: 'Chișinău',
						divisionRef: '1835000',
						divisionNumber: '2001/1',
						divisionName: 'Oficiu nr.1',
						divisionCategory: 'CargoBranch',
						divisionAddress: 'str. Test 1',
					},
				},
				profile,
			),
		).toEqual({
			...emptyShipping,
			deliveryMethod: 'novapost',
			firstName: 'Ana',
			lastName: 'Maria Rusu',
			phone: '60000002',
			settlement,
			division,
		});
	});

	it('picks "other" from an order delivered that way', () => {
		expect(
			prefillShipping(
				{
					addressId: null,
					address: {
						deliveryMethod: 'other',
						name: 'Ana Rusu',
						phone: '+37360000002',
						deliveryType: null,
					},
				},
				profile,
			),
		).toMatchObject({
			deliveryMethod: 'other',
			firstName: 'Ana',
			lastName: 'Rusu',
			phone: '60000002',
			settlement: null,
		});
	});

	it('leaves the method unselected for an old order', () => {
		expect(
			prefillShipping(
				{
					addressId: null,
					address: { name: 'Test', phone: '61033551', city: 'Chisinau' },
				},
				profile,
			),
		).toMatchObject({
			deliveryMethod: '',
			firstName: 'Test',
			lastName: 'Popescu',
		});
	});

	it('uses the profile when there is nothing else', () => {
		expect(
			prefillShipping({ addressId: null, address: null }, profile),
		).toEqual({
			...emptyShipping,
			firstName: 'Ion',
			lastName: 'Popescu',
			phone: '61033551',
		});
	});
});

describe('buildOrderShipping', () => {
	it('sends a new Nova Post address with the save flag', () => {
		expect(buildOrderShipping(form, true)).toEqual({
			shippingAddress: {
				deliveryMethod: 'novapost',
				firstName: 'Ion',
				lastName: 'Popescu',
				phone: '+37360000001',
				email: 'ion@example.test',
				deliveryType: 'warehouse',
				settlement,
				division,
			},
			saveAddress: true,
		});
	});

	it('does not ask to save when saving is not allowed', () => {
		expect(buildOrderShipping(form, false)).not.toHaveProperty('saveAddress');
	});

	it('sends only the id of a saved address', () => {
		expect(buildOrderShipping({ ...form, addressId: 'a1' }, true)).toEqual({
			addressId: 'a1',
		});
	});

	it('sends only the recipient for "other"', () => {
		expect(
			buildOrderShipping(
				{ ...form, deliveryMethod: 'other', addressId: 'a1' },
				true,
			),
		).toEqual({
			shippingAddress: {
				deliveryMethod: 'other',
				firstName: 'Ion',
				lastName: 'Popescu',
				phone: '+37360000001',
				email: 'ion@example.test',
			},
		});
	});
});

describe('order address errors', () => {
	it('maps server paths to form fields', () => {
		expect(shippingFieldOf('settlement.ref')).toBe('settlement');
		expect(shippingFieldOf('division.category')).toBe('division');
		expect(shippingFieldOf('email')).toBe('email');
		expect(shippingFieldOf('country')).toBeUndefined();
	});

	it('recognises invalid and missing addresses', () => {
		expect(
			getShippingIssue(
				axiosError(400, {
					error: 'Invalid shipping address',
					code: 'INVALID_SHIPPING_ADDRESS',
					fields: ['house', 'email'],
				}),
			),
		).toEqual({ kind: 'invalid', fields: ['house', 'email'] });
		expect(
			getShippingIssue(
				axiosError(404, {
					error: 'Address not found',
					code: 'ADDRESS_NOT_FOUND',
				}),
			),
		).toEqual({ kind: 'notFound' });
		expect(
			getShippingIssue(axiosError(409, { code: 'INSUFFICIENT_STOCK' })),
		).toBeNull();
	});
});
