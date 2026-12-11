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

/** Saved address as `/api/addresses` returns it. */
export type Address = Omit<AddressInput, 'division'> & {
	id: string;
	displayName?: string | null;
	division?: Partial<Division> | null;
	lastUsedAt?: string | null;
};
