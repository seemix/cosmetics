/** Nova Post delivery type of a saved address (backend contract, section 1). */
export type DeliveryType = 'warehouse' | 'postomat' | 'courier';

/** Point category from `/novapost/divisions`. */
export type DivisionCategory =
	| 'PostBranch'
	| 'CargoBranch'
	| 'PUDO'
	| 'Postomat';

export type Settlement = {
	ref: string;
	name: string;
	region?: string | null;
};

export type Division = {
	ref: string;
	name: string;
	category: DivisionCategory;
	number?: string | null;
	address?: string | null;
};

/** Body of POST / PATCH `/api/addresses`. */
export type AddressInput = {
	label?: string;
	firstName: string;
	lastName: string;
	phone: string;
	deliveryType: DeliveryType;
	settlement: Settlement;
	division?: Division;
	street?: string;
	house?: string;
	apartment?: string;
};

/**
 * Address copy kept in an order (`orders.shippingAddress`), flat. Old orders have only
 * `name`, `phone`, `email`, `city`, `address` and no `deliveryMethod`.
 */
export type ShippingSnapshot = {
	name?: string | null;
	phone?: string | null;
	email?: string | null;
	city?: string | null;
	address?: string | null;
	deliveryMethod?: 'novapost' | 'other' | 'pickup' | null;
	deliveryType?: DeliveryType | null;
	settlementRef?: string | null;
	settlementName?: string | null;
	settlementRegion?: string | null;
	divisionRef?: string | null;
	divisionNumber?: string | null;
	divisionName?: string | null;
	divisionCategory?: DivisionCategory | null;
	divisionAddress?: string | null;
	street?: string | null;
	house?: string | null;
	apartment?: string | null;
};

/**
 * `GET /api/addresses/default`: a saved address when `addressId` is set,
 * otherwise the snapshot of the last order, or nothing.
 */
export type DefaultAddress =
	| { addressId: string; address: Address }
	| { addressId: null; address: ShippingSnapshot | null };

/** Saved address as `/api/addresses` returns it. */
export type Address = Omit<AddressInput, 'division'> & {
	id: string;
	displayName?: string | null;
	division?: Partial<Division> | null;
	lastUsedAt?: string | null;
};
