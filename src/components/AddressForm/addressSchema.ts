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

export const addressSchema = (t: Translator) =>
	z
		.object({
			label: z.string().trim().max(50, t('fieldTooLong')),
			firstName: z
				.string()
				.trim()
				.min(1, t('fieldRequired'))
				.min(2, t('fieldTooShort')),
			lastName: z
				.string()
				.trim()
				.min(1, t('fieldRequired'))
				.min(2, t('fieldTooShort')),
			phone: z
				.string()
				.min(1, t('fieldRequired'))
				.regex(/^\d{8}$/, t('phoneMustBe8Digits')),
			deliveryType: z.enum(DELIVERY_TYPES),
			settlement: settlementSchema.nullable(),
			division: divisionSchema.nullable(),
			street: z.string().trim(),
			house: z.string().trim(),
			apartment: z.string().trim(),
		})
		.superRefine((data, ctx) => {
			const required = (path: string) =>
				ctx.addIssue({
					code: 'custom',
					message: t('fieldRequired'),
					path: [path],
				});

			if (!data.settlement) required('settlement');
			if (usesDivision(data.deliveryType)) {
				if (!divisionFits(data.division, data.deliveryType))
					required('division');
			} else {
				if (!data.street) required('street');
				if (!data.house) required('house');
			}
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
	const base = {
		label: data.label.trim(),
		firstName: data.firstName.trim(),
		lastName: data.lastName.trim(),
		phone: `${assets.phoneCode}${data.phone}`,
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
