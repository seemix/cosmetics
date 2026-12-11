import axios from 'axios';

import { apiClient } from '@/lib/api/client';
import type {
	Address,
	AddressInput,
	DefaultAddress,
	Division,
	Settlement,
} from '@/types/address';

/** The backend keeps at most three addresses per customer. */
export const MAX_ADDRESSES = 3;

/**
 * Addresses of the signed-in customer. Staff can read other customers' addresses too,
 * so the list is always filtered by the owner.
 */
export async function fetchAddresses(customerId: string): Promise<Address[]> {
	const { data } = await apiClient.get<{ docs: Address[] }>('addresses', {
		params: {
			'where[customer][equals]': customerId,
			sort: 'createdAt',
			limit: MAX_ADDRESSES * 2,
			depth: 0,
		},
	});
	return data.docs;
}

/** Checkout prefill for the signed-in customer (backend contract, section 3). */
export async function fetchDefaultAddress(): Promise<DefaultAddress> {
	const { data } = await apiClient.get<DefaultAddress>('addresses/default');
	return data;
}

export async function createAddress(address: AddressInput): Promise<Address> {
	const { data } = await apiClient.post<{ doc: Address }>('addresses', address);
	return data.doc;
}

export async function updateAddress(
	id: string,
	address: AddressInput,
): Promise<Address> {
	const { data } = await apiClient.patch<{ doc: Address }>(
		`addresses/${id}`,
		address,
	);
	return data.doc;
}

export async function deleteAddress(id: string): Promise<void> {
	await apiClient.delete(`addresses/${id}`);
}

export async function searchSettlements(
	q: string,
	signal?: AbortSignal,
): Promise<Settlement[]> {
	const { data } = await apiClient.get<{ items: Settlement[] }>(
		'novapost/settlements',
		{ params: { q }, signal },
	);
	return data.items;
}

export async function searchDivisions(
	params: { settlementRef: string; type: 'warehouse' | 'postomat'; q?: string },
	signal?: AbortSignal,
): Promise<Division[]> {
	const { data } = await apiClient.get<{ items: Division[] }>(
		'novapost/divisions',
		{ params, signal },
	);
	return data.items;
}

type PayloadValidationError = {
	errors?: {
		data?: { code?: string; errors?: { path?: string }[] };
	}[];
};

/** What went wrong when saving an address, as far as the form cares. */
export type AddressSaveError =
	| { kind: 'limit' }
	| { kind: 'validation'; paths: string[] }
	| { kind: 'other' };

export function getAddressSaveError(error: unknown): AddressSaveError {
	if (
		axios.isAxiosError<PayloadValidationError>(error) &&
		error.response?.status === 400
	) {
		const data = error.response.data?.errors?.[0]?.data;
		if (data?.code === 'ADDRESS_LIMIT') return { kind: 'limit' };
		const paths = (data?.errors ?? [])
			.map((item) => item.path)
			.filter((path): path is string => Boolean(path));
		return { kind: 'validation', paths };
	}
	return { kind: 'other' };
}

/** Nova Post is down (502); the user may retry. */
export function isNovaPostUnavailable(error: unknown): boolean {
	return axios.isAxiosError(error) && error.response?.status === 502;
}
