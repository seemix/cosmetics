import { z } from 'zod';

import { assets } from '@/config/assets';
import type {
	Address,
	AddressInput,
	DeliveryType,
	Division,
	DivisionCategory,
} from '@/types/address';

type Translator = (key: string) => string;

export const DELIVERY_TYPES = ['warehouse', 'postomat', 'courier'] as const;

/** Point categories allowed for each delivery type (backend contract, section 1). */
export const DIVISION_CATEGORIES: Record<
	'warehouse' | 'postomat',
	readonly DivisionCategory[]
> = {
	warehouse: ['PostBranch', 'CargoBranch', 'PUDO'],
	postomat: ['Postomat'],
};

export const usesDivision = (
	type: DeliveryType,
): type is 'warehouse' | 'postomat' =>
	type === 'warehouse' || type === 'postomat';

/** Whether a point can be kept after the delivery type changes. */
export const divisionFits = (
	division: Pick<Division, 'category'> | null,
	type: DeliveryType,
): boolean =>
	Boolean(
		division &&
			usesDivision(type) &&
			DIVISION_CATEGORIES[type].includes(division.category),
	);

const settlementSchema = z.object({
	ref: z.string(),
	name: z.string(),
	region: z.string().nullish(),
});

const divisionSchema = z.object({
	ref: z.string(),
	name: z.string(),
	category: z.enum(['PostBranch', 'CargoBranch', 'PUDO', 'Postomat']),
	number: z.string().nullish(),
	address: z.string().nullish(),
});

/** Recipient fields; checked by `checkRecipient`, so a form can skip them when they are not used. */
export const recipientShape = {
	firstName: z.string(),
	lastName: z.string(),
	phone: z.string(),
};

/** Where the parcel goes; checked by `checkPlace`. */
export const placeShape = {
	deliveryType: z.enum(DELIVERY_TYPES),
	settlement: settlementSchema.nullable(),
	division: divisionSchema.nullable(),
	street: z.string(),
	house: z.string(),
	apartment: z.string(),
};

export type RecipientValues = z.infer<z.ZodObject<typeof recipientShape>>;
export type PlaceValues = z.infer<z.ZodObject<typeof placeShape>>;

const issue = (ctx: z.RefinementCtx, path: string, message: string) =>
	ctx.addIssue({ code: 'custom', message, path: [path] });

export function checkRecipient(
	data: RecipientValues,
	ctx: z.RefinementCtx,
	t: Translator,
) {
	for (const path of ['firstName', 'lastName'] as const) {
		const value = data[path].trim();
		if (!value) issue(ctx, path, t('fieldRequired'));
		else if (value.length < 2) issue(ctx, path, t('fieldTooShort'));
	}
	if (!data.phone) issue(ctx, 'phone', t('fieldRequired'));
	else if (!/^\d{8}$/.test(data.phone))
		issue(ctx, 'phone', t('phoneMustBe8Digits'));
}

export function checkPlace(
	data: PlaceValues,
	ctx: z.RefinementCtx,
	t: Translator,
) {
	if (!data.settlement) issue(ctx, 'settlement', t('fieldRequired'));
	if (usesDivision(data.deliveryType)) {
		if (!divisionFits(data.division, data.deliveryType))
			issue(ctx, 'division', t('fieldRequired'));
	} else {
		if (!data.street.trim()) issue(ctx, 'street', t('fieldRequired'));
		if (!data.house.trim()) issue(ctx, 'house', t('fieldRequired'));
	}
}

export const addressSchema = (t: Translator) =>
	z
		.object({
			label: z.string().trim().max(50, t('fieldTooLong')),
			...recipientShape,
			...placeShape,
		})
		.superRefine((data, ctx) => {
			checkRecipient(data, ctx, t);
			checkPlace(data, ctx, t);
		});

export type AddressFormData = z.infer<ReturnType<typeof addressSchema>>;

export const emptyAddressForm: AddressFormData = {
	label: '',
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

/** `+37360000001` → `60000001`: the form keeps the 8 digits after the country code. */
export function toLocalPhone(phone: string | null | undefined): string {
	const digits = (phone ?? '').replace(/\D/g, '');
	const code = assets.phoneCode.replace(/\D/g, '');
	return digits.length === code.length + 8 && digits.startsWith(code)
		? digits.slice(code.length)
		: digits;
}

/** Form values of a saved address. */
export function addressToForm(address: Address): AddressFormData {
	const { division } = address;
	return {
		label: address.label ?? '',
		firstName: address.firstName ?? '',
		lastName: address.lastName ?? '',
		phone: toLocalPhone(address.phone),
		deliveryType: address.deliveryType,
		settlement: address.settlement?.ref ? address.settlement : null,
		division:
			division?.ref && division.name && division.category
				? (division as Division)
				: null,
		street: address.street ?? '',
		house: address.house ?? '',
		apartment: address.apartment ?? '',
	};
}

/**
 * Request body: only the fields of the chosen delivery type
 * (the server drops the others on its own, but they are not sent at all).
 */
export function formToAddress(data: AddressFormData): AddressInput {
	return {
		label: data.label.trim(),
		...recipientToAddress(data),
		...placeToAddress(data),
	};
}

export function recipientToAddress(data: RecipientValues) {
	return {
		firstName: data.firstName.trim(),
		lastName: data.lastName.trim(),
		phone: `${assets.phoneCode}${data.phone}`,
	};
}

/** The place part of the request body, with the fields of the chosen delivery type only. */
export function placeToAddress(
	data: PlaceValues,
): Omit<AddressInput, 'label' | 'firstName' | 'lastName' | 'phone'> {
	const base = {
		deliveryType: data.deliveryType,
		// Validated by the schema; the cast only narrows `null`.
		settlement: data.settlement as AddressInput['settlement'],
	};

	if (usesDivision(data.deliveryType)) {
		return { ...base, division: data.division as Division };
	}
	return {
		...base,
		street: data.street.trim(),
		house: data.house.trim(),
		apartment: data.apartment.trim(),
	};
}

/** Where the parcel goes: the point for a branch or postomat, the street for a courier. */
export function placeOf(address: Address): string {
	if (usesDivision(address.deliveryType)) return address.division?.name ?? '';
	const street = [address.street, address.house].filter(Boolean).join(' ');
	return address.apartment ? `${street}, ${address.apartment}` : street;
}
