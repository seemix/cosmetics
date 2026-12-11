import {
	placeToAddress,
	recipientToAddress,
	toLocalPhone,
} from '@/components/AddressForm/addressSchema';
import type { CheckoutFormData } from '@/components/CheckoutForm/checkoutSchema';
import type { NewOrder } from '@/stores/checkout.store';
import type { DefaultAddress, ShippingSnapshot } from '@/types/address';

/** Delivery part of the checkout form. */
export type ShippingFormValues = Pick<
	CheckoutFormData,
	| 'deliveryMethod'
	| 'addressId'
	| 'firstName'
	| 'lastName'
	| 'phone'
	| 'deliveryType'
	| 'settlement'
	| 'division'
	| 'street'
	| 'house'
	| 'apartment'
>;

export const emptyShipping: ShippingFormValues = {
	deliveryMethod: '',
	addressId: '',
	firstName: '',
	lastName: '',
	phone: '',
	deliveryType: 'warehouse',
	settlement: null,
	division: null,
	street: '',
	house: '',
	apartment: '',
};

/** Profile fields used as the recipient when nothing better is known. */
export type ProfileContact = {
	name?: string | null;
	surname?: string | null;
	phone?: string | null;
};

/** Delivery method of an order snapshot; old snapshots carry only `deliveryType` or nothing. */
function methodOf(snapshot: ShippingSnapshot): 'novapost' | 'other' | '' {
	if (snapshot.deliveryMethod === 'novapost') return 'novapost';
	if (snapshot.deliveryMethod === 'other') return 'other';
	if (!snapshot.deliveryMethod && snapshot.deliveryType) return 'novapost';
	return '';
}

/** Form values from the snapshot of the last order: a new address, not a saved one. */
export function snapshotToShipping(
	snapshot: ShippingSnapshot,
): Partial<ShippingFormValues> {
	const [firstName = '', ...rest] = (snapshot.name ?? '')
		.trim()
		.split(/\s+/)
		.filter(Boolean);
	const contact = {
		firstName,
		lastName: rest.join(' '),
		phone: toLocalPhone(snapshot.phone),
	};
	const method = methodOf(snapshot);
	if (method !== 'novapost') return { ...contact, deliveryMethod: method };

	return {
		...contact,
		deliveryMethod: 'novapost',
		addressId: '',
		deliveryType: snapshot.deliveryType ?? 'warehouse',
		settlement:
			snapshot.settlementRef && snapshot.settlementName
				? {
						ref: snapshot.settlementRef,
						name: snapshot.settlementName,
						region: snapshot.settlementRegion ?? null,
					}
				: null,
		division:
			snapshot.divisionRef && snapshot.divisionName && snapshot.divisionCategory
				? {
						ref: snapshot.divisionRef,
						name: snapshot.divisionName,
						category: snapshot.divisionCategory,
						number: snapshot.divisionNumber ?? null,
						address: snapshot.divisionAddress ?? null,
					}
				: null,
		street: snapshot.street ?? '',
		house: snapshot.house ?? '',
		apartment: snapshot.apartment ?? '',
	};
}

/**
 * Delivery values to start the checkout with (backend contract, section 3):
 * a saved address is selected as is; an order snapshot fills the new-address form;
 * the recipient falls back to the profile.
 */
export function prefillShipping(
	defaults: DefaultAddress | null,
	profile: ProfileContact | null,
): ShippingFormValues {
	const fromProfile = {
		firstName: profile?.name ?? '',
		lastName: profile?.surname ?? '',
		phone: toLocalPhone(profile?.phone),
	};

	if (defaults?.addressId) {
		return {
			...emptyShipping,
			...fromProfile,
			deliveryMethod: 'novapost',
			addressId: defaults.addressId,
		};
	}

	const fromSnapshot = defaults?.address
		? snapshotToShipping(defaults.address)
		: {};
	return {
		...emptyShipping,
		...fromSnapshot,
		firstName: fromSnapshot.firstName || fromProfile.firstName,
		lastName: fromSnapshot.lastName || fromProfile.lastName,
		phone: fromSnapshot.phone || fromProfile.phone,
	};
}

/** Delivery part of `POST /orders/create`. `canSave`: signed in and under the address limit. */
export function buildOrderShipping(
	data: CheckoutFormData,
	canSave: boolean,
): Pick<NewOrder, 'addressId' | 'shippingAddress' | 'saveAddress'> {
	const email = data.email.trim();

	if (data.deliveryMethod === 'other') {
		return {
			shippingAddress: {
				deliveryMethod: 'other',
				...recipientToAddress(data),
				email,
			},
		};
	}

	if (data.addressId) return { addressId: data.addressId };

	return {
		shippingAddress: {
			deliveryMethod: 'novapost',
			...recipientToAddress(data),
			email,
			...placeToAddress(data),
		},
		...(canSave && data.saveAddress ? { saveAddress: true } : {}),
	};
}

/** Form field named by a server path (`settlement.ref` → `settlement`), if the form has it. */
export function shippingFieldOf(
	path: string,
): keyof CheckoutFormData | undefined {
	const field = path.split('.')[0];
	return field === 'email' || field in emptyShipping
		? (field as keyof CheckoutFormData)
		: undefined;
}
