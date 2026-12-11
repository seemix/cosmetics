import type { AddressInput } from '@/types/address';

export type OrderItemType = {
	id: string;
	title: string;
	subtitle: string;
	slug: string;
	price: number;
	quantity: number;
	thumbnail: string;
};

export interface IShippingAddress {
	address: string;
	email: string;
	name: string;
	phone: string;
	city: string;
}

/**
 * `shippingAddress` of `POST /orders/create`: a new Nova Post address
 * or just the recipient for "other" delivery (backend contract, sections 5Б and 5В).
 */
export type OrderShippingInput = {
	deliveryMethod: 'novapost' | 'other';
	firstName: string;
	lastName: string;
	phone: string;
	email: string;
} & Partial<Omit<AddressInput, 'label' | 'firstName' | 'lastName' | 'phone'>>;

/** Statuses the site knows; `GET /orders/my` may return others in the future. */
export type OrderStatus =
	| 'pending'
	| 'paid'
	| 'backorder'
	| 'shipped'
	| 'cancelled';

export interface IOrder {
	id: string;
	createdAt: string;
	orderNumber: string;
	total: number;
	status?: OrderStatus | (string & {});
	items: OrderItemType[];
	shippingAddress: IShippingAddress;
	/** Nova Post shipment; `ttn: null` until the manager enters the number. */
	shipment?: OrderShipment | null;
}

/** Shipment of an order in `GET /orders/my` (backend contract, section 6). */
export type OrderShipment = {
	ttn: string | null;
	/** In the request language; null until the status was requested. */
	statusText: string | null;
};
