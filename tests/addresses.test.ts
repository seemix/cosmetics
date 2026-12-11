import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
	type AddressFormData,
	addressSchema,
	addressToForm,
	divisionFits,
	emptyAddressForm,
	formToAddress,
	toLocalPhone,
} from '@/components/AddressForm/addressSchema';
import {
	getAddressSaveError,
	isNovaPostUnavailable,
} from '@/lib/api/addresses';
import type { Address } from '@/types/address';

const t = (key: string) => key;

const settlement = { ref: '175133', name: 'Chișinău', region: 'Chișinău' };
const branch = {
	ref: '1835000',
	number: '2001/1',
	name: 'Oficiu nr.1',
	category: 'CargoBranch' as const,
	address: 'str. Test 1',
};

const warehouseForm: AddressFormData = {
	...emptyAddressForm,
	label: 'Дім',
	firstName: 'Ion',
	lastName: 'Popescu',
	phone: '60000001',
	settlement,
	division: branch,
};

const issuePaths = (data: unknown) =>
	addressSchema(t)
		.safeParse(data)
		.error?.issues.map((issue) => issue.path.join('.')) ?? [];

function axiosError(status: number, data: unknown) {
	return new AxiosError('failed', String(status), undefined, undefined, {
		status,
		data,
		statusText: '',
		headers: {},
		config: { headers: new AxiosHeaders() },
	});
}

describe('addressSchema', () => {
	it('accepts a branch address', () => {
		expect(issuePaths(warehouseForm)).toEqual([]);
	});

	it('requires the settlement and a point for a branch', () => {
		expect(
			issuePaths({ ...warehouseForm, settlement: null, division: null }),
		).toEqual(['settlement', 'division']);
	});

	it('rejects a branch as a postomat', () => {
		expect(issuePaths({ ...warehouseForm, deliveryType: 'postomat' })).toEqual([
			'division',
		]);
	});

	it('requires street and house for a courier, not the point', () => {
		expect(
			issuePaths({ ...warehouseForm, deliveryType: 'courier', division: null }),
		).toEqual(['street', 'house']);
	});

	it('limits the label to 50 characters', () => {
		expect(issuePaths({ ...warehouseForm, label: 'x'.repeat(51) })).toEqual([
			'label',
		]);
	});
});

describe('divisionFits', () => {
	it('matches the point category to the delivery type', () => {
		expect(divisionFits(branch, 'warehouse')).toBe(true);
		expect(divisionFits(branch, 'postomat')).toBe(false);
		expect(divisionFits({ category: 'Postomat' }, 'postomat')).toBe(true);
		expect(divisionFits(branch, 'courier')).toBe(false);
		expect(divisionFits(null, 'warehouse')).toBe(false);
	});
});

describe('address conversion', () => {
	it('strips the country code from the phone', () => {
		expect(toLocalPhone('+37360000001')).toBe('60000001');
		expect(toLocalPhone('60000001')).toBe('60000001');
		expect(toLocalPhone(null)).toBe('');
	});

	it('sends only the fields of a branch address', () => {
		expect(
			formToAddress({ ...warehouseForm, street: 'left over', house: '1' }),
		).toEqual({
			label: 'Дім',
			firstName: 'Ion',
			lastName: 'Popescu',
			phone: '+37360000001',
			deliveryType: 'warehouse',
			settlement,
			division: branch,
		});
	});

	it('sends only the fields of a courier address', () => {
		expect(
			formToAddress({
				...warehouseForm,
				label: '',
				deliveryType: 'courier',
				street: ' bd. Decebal ',
				house: '91',
				apartment: '12',
			}),
		).toEqual({
			label: '',
			firstName: 'Ion',
			lastName: 'Popescu',
			phone: '+37360000001',
			deliveryType: 'courier',
			settlement,
			street: 'bd. Decebal',
			house: '91',
			apartment: '12',
		});
	});

	it('fills the form from a saved courier address', () => {
		const saved: Address = {
			id: 'a1',
			firstName: 'Ana',
			lastName: 'Rusu',
			phone: '+37360000002',
			deliveryType: 'courier',
			settlement: { ref: '175133', name: 'Chișinău' },
			division: { ref: null, name: null, category: null } as never,
			street: 'bd. Decebal',
			house: '91',
		};
		expect(addressToForm(saved)).toMatchObject({
			label: '',
			phone: '60000002',
			division: null,
			street: 'bd. Decebal',
			house: '91',
			apartment: '',
		});
	});
});

describe('getAddressSaveError', () => {
	it('recognises the address limit', () => {
		const error = axiosError(400, {
			errors: [
				{
					data: {
						code: 'ADDRESS_LIMIT',
						errors: [{ path: 'customer', message: 'limit' }],
					},
				},
			],
		});
		expect(getAddressSaveError(error)).toEqual({ kind: 'limit' });
	});

	it('returns the field paths of a validation error', () => {
		const error = axiosError(400, {
			errors: [
				{ data: { errors: [{ path: 'division.ref' }, { path: 'street' }] } },
			],
		});
		expect(getAddressSaveError(error)).toEqual({
			kind: 'validation',
			paths: ['division.ref', 'street'],
		});
	});

	it('treats anything else as a generic failure', () => {
		expect(getAddressSaveError(axiosError(500, {}))).toEqual({ kind: 'other' });
		expect(getAddressSaveError(new Error('x'))).toEqual({ kind: 'other' });
	});
});

describe('isNovaPostUnavailable', () => {
	it('is true only for 502', () => {
		expect(
			isNovaPostUnavailable(axiosError(502, { code: 'NOVA_POST_UNAVAILABLE' })),
		).toBe(true);
		expect(isNovaPostUnavailable(axiosError(400, {}))).toBe(false);
	});
});
