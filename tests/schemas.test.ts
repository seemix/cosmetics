import { describe, expect, it } from 'vitest';
import { checkoutSchema } from '@/components/CheckoutForm/checkoutSchema';
import { createRegisterSchema } from '@/components/RegisterForm/registerSchema';

const t = (key: string) => key;

const order = {
	email: 'ion@example.com',
	deliveryMethod: 'other',
	addressId: '',
	firstName: 'Ion',
	lastName: 'Popescu',
	phone: '61033551',
	deliveryType: 'warehouse' as const,
	settlement: null,
	division: null,
	street: '',
	house: '',
	apartment: '',
	saveAddress: false,
	paymentType: 'cash' as const,
};

const paths = (data: unknown) =>
	checkoutSchema(t)
		.safeParse(data)
		.error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('checkoutSchema', () => {
	it('accepts a cash order without SRL', () => {
		expect(checkoutSchema(t).safeParse(order).success).toBe(true);
	});

	it('requires SRL of 5..80 chars for a bank transfer', () => {
		const schema = checkoutSchema(t);
		const short = schema.safeParse({
			...order,
			paymentType: 'transfer',
			SRL: 'abc',
		});
		expect(short.success).toBe(false);
		expect(short.error?.issues[0].path).toEqual(['SRL']);
		expect(
			schema.safeParse({
				...order,
				paymentType: 'transfer',
				SRL: 'SRL Company',
			}).success,
		).toBe(true);
	});

	it('rejects a phone that is not 8 digits', () => {
		expect(
			checkoutSchema(t).safeParse({ ...order, phone: '123' }).success,
		).toBe(false);
	});

	it('requires a delivery method', () => {
		expect(paths({ ...order, deliveryMethod: '' })).toEqual(['deliveryMethod']);
	});

	it('requires the Nova Post address only for a new address', () => {
		expect(paths({ ...order, deliveryMethod: 'novapost' })).toEqual([
			'settlement',
			'division',
		]);
		expect(
			paths({
				...order,
				deliveryMethod: 'novapost',
				addressId: 'a1',
				firstName: '',
				phone: '',
			}),
		).toEqual([]);
	});
});

describe('registerSchema', () => {
	it('reports mismatched passwords on confirmPassword', () => {
		const res = createRegisterSchema(t).safeParse({
			name: 'Ion',
			surname: 'Popescu',
			email: 'ion@example.com',
			phone: '61033551',
			password: 'secret1',
			confirmPassword: 'secret2',
			locale: 'ru',
		});
		expect(res.success).toBe(false);
		expect(res.error?.issues[0]).toMatchObject({
			path: ['confirmPassword'],
			message: 'passwordsDontMatch',
		});
	});
});
