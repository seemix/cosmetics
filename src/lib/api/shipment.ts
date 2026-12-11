import axios from 'axios';

import { apiClient } from '@/lib/api/client';

/** Shipment as `POST /orders/:id/shipment/refresh` returns it (backend contract, section 7). */
export type RefreshedShipment = {
	ttn: string;
	statusCode: string | null;
	statusText: string | null;
	statusUpdatedAt: string | null;
	/** The status will not change any more. */
	final: boolean;
};

/**
 * Asks the backend to update the Nova Post status of an order.
 * `refreshed: false` means the saved status came back (it is recent or final); that is not an error.
 */
export async function refreshShipment(
	orderId: string,
	language: string,
): Promise<{ refreshed: boolean; shipment: RefreshedShipment }> {
	const { data } = await apiClient.post<{
		refreshed: boolean;
		shipment: RefreshedShipment;
	}>(`orders/${orderId}/shipment/refresh`, undefined, {
		// The status name comes translated by this header.
		headers: { 'Accept-Language': language },
	});
	return data;
}

export type ShipmentRefreshError =
	| { kind: 'unauthorized' }
	/** Nova Post does not know the number yet; the saved shipment, if the server sent it. */
	| { kind: 'notFoundYet'; shipment?: Partial<RefreshedShipment> }
	| { kind: 'noTtn' }
	| { kind: 'unavailable' }
	| { kind: 'other' };

type RefreshErrorResponse = {
	code?: string;
	shipment?: Partial<RefreshedShipment>;
};

export function getShipmentRefreshError(error: unknown): ShipmentRefreshError {
	if (!axios.isAxiosError<RefreshErrorResponse>(error))
		return { kind: 'other' };
	const { status, data } = error.response ?? {};
	if (status === 401) return { kind: 'unauthorized' };
	if (status === 404 && data?.code === 'SHIPMENT_NOT_FOUND') {
		return { kind: 'notFoundYet', shipment: data.shipment };
	}
	if (status === 409 && data?.code === 'NO_TTN') return { kind: 'noTtn' };
	if (status === 502) return { kind: 'unavailable' };
	return { kind: 'other' };
}
