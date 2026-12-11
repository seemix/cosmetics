import { z } from 'zod';
import {
	checkPlace,
	checkRecipient,
	placeShape,
	recipientShape,
} from '@/components/AddressForm/addressSchema';

type Translator = (key: string) => string;

/** Delivery methods a customer can pick on the site (Q21). */
export const DELIVERY_METHODS = ['novapost', 'other'] as const;

export const checkoutSchema = (t: Translator) =>
	z
		.object({
			email: z.string().min(1, t('fieldRequired')).email(t('incorrectEmail')),
			/** '' until the customer picks one. */
			deliveryMethod: z.string(),
			/** A saved address, or '' for a new one. */
			addressId: z.string(),
			...recipientShape,
			...placeShape,
			saveAddress: z.boolean(),
			paymentType: z.enum(['cash', 'transfer'] as const, {
				error: t('fieldRequired'),
			}),
			SRL: z.string().optional(),
			comment: z.string().optional(),
		})
		.superRefine((data, ctx) => {
			if (data.deliveryMethod === 'other') {
				checkRecipient(data, ctx, t);
			} else if (data.deliveryMethod === 'novapost') {
				if (!data.addressId) {
					checkRecipient(data, ctx, t);
					checkPlace(data, ctx, t);
				}
			} else {
				ctx.addIssue({
					code: 'custom',
					message: t('chooseDeliveryMethod'),
					path: ['deliveryMethod'],
				});
			}

			if (data.paymentType === 'transfer') {
				const srlValue = data.SRL?.trim() || '';

				if (srlValue.length < 5) {
					ctx.addIssue({
						code: 'custom',
						message: t('fieldTooShort'),
						path: ['SRL'],
					});
				} else if (srlValue.length > 80) {
					ctx.addIssue({
						code: 'custom',
						message: t('fieldTooLong'),
						path: ['SRL'],
					});
				}
			}
		});

export type CheckoutFormData = z.infer<ReturnType<typeof checkoutSchema>>;
