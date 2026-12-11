'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { MdOutlineCheckBox } from 'react-icons/md';
import { useShallow } from 'zustand/react/shallow';
import { placeOf } from '@/components/AddressForm/addressSchema';
import PlaceFields from '@/components/AddressForm/PlaceFields';
import RecipientFields from '@/components/AddressForm/RecipientFields';
import {
	type CheckoutFormData,
	checkoutSchema,
	DELIVERY_METHODS,
} from '@/components/CheckoutForm/checkoutSchema';
import {
	buildOrderShipping,
	emptyShipping,
	prefillShipping,
	shippingFieldOf,
} from '@/components/CheckoutForm/checkoutShipping';
import FormInput from '@/components/FormInput/FormInput';
import Loader from '@/components/Loader/Loader';
import { useRouter } from '@/i18n/navigation';
import {
	fetchAddresses,
	fetchDefaultAddress,
	MAX_ADDRESSES,
} from '@/lib/api/addresses';
import { useAuthStore } from '@/stores/auth.store';
import { useCartStore } from '@/stores/cart.store';
import { useCheckoutStore } from '@/stores/checkout.store';
import type { Address, DefaultAddress } from '@/types/address';

const choiceClass = (checked: boolean, invalid: boolean) =>
	`w-full border p-3 text-sm transition-all duration-300 flex items-center justify-center text-center relative ${
		invalid
			? 'border-red-500 bg-red-50'
			: checked
				? 'border-black text-black'
				: 'bg-transparent border-gray-300 text-gray-600 hover:text-[var(--main)] hover:border-[var(--main)]'
	}`;

const addressOptionClass = (checked: boolean) =>
	`flex gap-3 border p-3 text-sm cursor-pointer transition-colors ${
		checked ? 'border-black' : 'border-gray-300 hover:border-[var(--main)]'
	}`;

export default function CheckoutForm() {
	const router = useRouter();
	const t = useTranslations();
	const t2 = useTranslations('Validation');
	const user = useAuthStore((s) => s.user);
	const userId = user?.id;
	const {
		success,
		orderNumber,
		loading,
		error,
		stockIssues,
		shippingIssue,
		createNewOrder,
		resolveStockIssue,
	} = useCheckoutStore(
		useShallow((s) => ({
			success: s.success,
			orderNumber: s.orderNumber,
			loading: s.loading,
			error: s.error,
			stockIssues: s.stockIssues,
			shippingIssue: s.shippingIssue,
			createNewOrder: s.createNewOrder,
			resolveStockIssue: s.resolveStockIssue,
		})),
	);
	const { clear, cart, updateQty, removeItem, itemLoading } = useCartStore(
		useShallow((s) => ({
			clear: s.clear,
			cart: s.cart,
			updateQty: s.updateQty,
			removeItem: s.removeItem,
			itemLoading: s.itemLoading,
		})),
	);
	// Saved addresses of the signed-in customer; always empty for a guest.
	const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);

	const reduceTo = async (productId: string, quantity: number) => {
		await updateQty({ cartId: cart?.id, productId, quantity });
		if (!useCartStore.getState().error) resolveStockIssue(productId);
	};
	const removeFromOrder = async (productId: string) => {
		await removeItem(cart?.id, productId);
		if (!useCartStore.getState().cart?.items.some((i) => i.id === productId))
			resolveStockIssue(productId);
	};
	const locale = useLocale();

	const schema = checkoutSchema(t2);
	const form = useForm<CheckoutFormData>({
		defaultValues: {
			email: user?.email ?? '',
			...emptyShipping,
			saveAddress: false,
			SRL: '',
			comment: '',
		},
		resolver: zodResolver(schema),
		mode: 'onSubmit',
	});
	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
		getValues,
		setValue,
		setError,
		reset,
	} = form;

	// Prefill once per signed-in customer: saved addresses and the default address (contract, section 3).
	useEffect(() => {
		const profile = useAuthStore.getState().user;
		if (!userId || !profile) {
			setSavedAddresses([]);
			setValue('addressId', '');
			return;
		}

		let cancelled = false;
		const apply = (list: Address[], defaults: DefaultAddress | null) => {
			if (cancelled) return;
			setSavedAddresses(list);
			// A saved address missing from the list is not offered: start with an empty form instead.
			const known =
				defaults?.addressId && !list.some((a) => a.id === defaults.addressId)
					? null
					: defaults;
			reset({
				...getValues(),
				email: profile.email ?? '',
				...prefillShipping(known, profile),
			});
		};

		Promise.all([fetchAddresses(userId), fetchDefaultAddress()])
			.then(([list, defaults]) => apply(list, defaults))
			.catch((err) => {
				console.error(err);
				apply([], null);
			});

		return () => {
			cancelled = true;
		};
	}, [userId, getValues, reset, setValue]);

	// Address errors from the server: highlight the fields, or drop a saved address that is gone.
	useEffect(() => {
		if (!shippingIssue) return;
		if (shippingIssue.kind === 'notFound') {
			setValue('addressId', '');
			if (userId) {
				fetchAddresses(userId)
					.then(setSavedAddresses)
					.catch((err) => console.error(err));
			}
			return;
		}
		for (const path of shippingIssue.fields) {
			const field = shippingFieldOf(path);
			if (field) setError(field, { message: t2('incorrectFormat') });
		}
	}, [shippingIssue, userId, setValue, setError, t2]);

	useEffect(() => {
		if (!success || !orderNumber) return;
		const timer = setTimeout(() => {
			reset();
			clear();
			router.push('/checkout/success');
		}, 200);
		return () => clearTimeout(timer);
	}, [success, reset, router, orderNumber, clear]);

	const selectedPayment = watch('paymentType');
	const deliveryMethod = watch('deliveryMethod');
	const addressId = watch('addressId');
	const canSave = Boolean(user) && savedAddresses.length < MAX_ADDRESSES;

	const onSubmit = (data: CheckoutFormData) => {
		createNewOrder(
			{
				...buildOrderShipping(data, canSave),
				paymentType: data.paymentType,
				SRL: data.SRL,
				comment: data.comment,
			},
			locale,
		);
	};

	if (!cart?.items?.length)
		return (
			<h2 className={'text-center text-2xl'}>{t('Checkout.addItemsToCart')}</h2>
		);

	return (
		<FormProvider {...form}>
			<form
				className={'mt-3 mx-auto w-full max-w-2xl px-3'}
				onSubmit={handleSubmit(onSubmit)}
				noValidate
			>
				<div className={'flex flex-col gap-3'}>
					{/* Email */}
					<div className={'md:w-1/2'}>
						<FormInput
							label={'Email'}
							register={register('email')}
							id={'email'}
							type={'email'}
							error={errors.email}
							readOnly={!!user?.email}
						/>
					</div>

					{/* Delivery method (Q21) */}
					<fieldset>
						<legend className={'block text-xs font-medium mb-1'}>
							{t('Checkout.deliveryMethod')}
						</legend>
						<div className={'grid grid-cols-1 md:grid-cols-2 gap-2'}>
							{DELIVERY_METHODS.map((method) => (
								<label key={method} className={'w-full cursor-pointer'}>
									<input
										type={'radio'}
										value={method}
										{...register('deliveryMethod')}
										className={'sr-only'}
									/>
									<div
										className={choiceClass(
											deliveryMethod === method,
											Boolean(errors.deliveryMethod),
										)}
									>
										<span className={'text-xs'}>
											{method === 'novapost'
												? t('Checkout.methodNovaPost')
												: t('Checkout.methodOther')}
										</span>
										{deliveryMethod === method && (
											<MdOutlineCheckBox
												size={20}
												className={'ml-2 absolute top-1 right-0 w-8'}
											/>
										)}
									</div>
								</label>
							))}
						</div>
						<div className={'h-4'}>
							{errors.deliveryMethod && (
								<p className={'mt-1 text-xs text-red-600'}>
									{errors.deliveryMethod.message}
								</p>
							)}
						</div>
					</fieldset>

					{deliveryMethod === 'other' && (
						<div className={'flex flex-col gap-2'}>
							<p className={'text-sm text-gray-600'}>
								{t('Checkout.otherHint')}
							</p>
							<p className={'text-sm font-medium'}>
								{t('Addresses.recipient')}
							</p>
							<RecipientFields idPrefix={'checkout'} />
						</div>
					)}

					{deliveryMethod === 'novapost' && (
						<div className={'flex flex-col gap-2'}>
							{savedAddresses.length > 0 && (
								<fieldset className={'flex flex-col gap-2 mb-2'}>
									<legend className={'text-sm font-medium mb-2'}>
										{t('Checkout.shippingAddress')}
									</legend>
									{savedAddresses.map((address) => (
										<label
											key={address.id}
											className={addressOptionClass(addressId === address.id)}
										>
											<input
												type={'radio'}
												value={address.id}
												{...register('addressId')}
												className={'mt-1'}
											/>
											<span className={'flex flex-col gap-0.5'}>
												{address.label && (
													<span className={'font-medium'}>{address.label}</span>
												)}
												<span>
													<span className={'text-gray-500'}>
														{t(`Addresses.type.${address.deliveryType}`)}:
													</span>{' '}
													{[address.settlement?.name, placeOf(address)]
														.filter(Boolean)
														.join(', ')}
												</span>
												<span className={'text-gray-600'}>
													{address.firstName} {address.lastName},{' '}
													{address.phone}
												</span>
											</span>
										</label>
									))}
									<label className={addressOptionClass(addressId === '')}>
										<input
											type={'radio'}
											value={''}
											{...register('addressId')}
										/>
										{t('Checkout.newAddress')}
									</label>
								</fieldset>
							)}

							{addressId === '' && (
								<>
									<p className={'text-sm font-medium'}>
										{t('Addresses.recipient')}
									</p>
									<RecipientFields idPrefix={'checkout'} />
									<PlaceFields idPrefix={'checkout'} />
									{/* Hidden for guests and at three saved addresses. */}
									{canSave && (
										<label
											className={
												'flex items-center gap-2 text-sm cursor-pointer mb-2'
											}
										>
											<input type={'checkbox'} {...register('saveAddress')} />
											{t('Checkout.saveAddress')}
										</label>
									)}
								</>
							)}
						</div>
					)}

					{/*Payment Selector*/}
					<div>
						<label
							htmlFor={'paymentType'}
							className={'block text-xs font-medium'}
						>
							{t('Checkout.paymentMethod')}
						</label>

						<div className={'grid grid-cols-1 md:grid-cols-2 gap-2'}>
							{['cash', 'transfer'].map((method) => {
								const isChecked = selectedPayment === method;

								return (
									<label key={method} className={'w-full cursor-pointer'}>
										<input
											type={'radio'}
											value={method}
											{...register('paymentType')}
											className={'sr-only'}
										/>

										<div
											className={choiceClass(
												isChecked,
												Boolean(errors.paymentType),
											)}
										>
											<span className={'text-xs'}>
												{method === 'cash'
													? t('Checkout.cashCourier')
													: t('Checkout.transfer')}
											</span>
											{isChecked && (
												<MdOutlineCheckBox
													size={20}
													className={'ml-2 absolute top-1 right-0 w-8'}
												/>
											)}
										</div>
									</label>
								);
							})}
						</div>

						<div className={'h-4'}>
							{errors.paymentType && (
								<p className={'mt-1 text-xs text-red-600'}>
									{errors.paymentType.message}
								</p>
							)}
						</div>
					</div>
					<AnimatePresence>
						{selectedPayment === 'transfer' && (
							<motion.div
								key={'srl-field-container'}
								initial={{ height: 0, opacity: 0 }}
								animate={{
									height: 'auto',
									opacity: 1,
									transition: {
										height: { duration: 0.3 },
										opacity: { duration: 0.2, delay: 0.05 },
									},
								}}
								exit={{
									height: 0,
									opacity: 0,
									transition: {
										height: { duration: 0.2 },
										opacity: { duration: 0.15 },
									},
								}}
								className={'overflow-hidden'}
							>
								<div className={'pb-2 px-1 mx-0'}>
									<FormInput
										label={'SRL'}
										register={register('SRL')}
										id={'SRL'}
										error={errors.SRL}
									/>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
					{/*Comment*/}
					<FormInput
						label={t('Checkout.comment')}
						register={register('comment')}
						id={'comment'}
					/>
				</div>
				<div className={'w-full flex justify-center'}>
					<button
						type={'submit'}
						disabled={loading}
						className={`my-10 mx-auto border border-gray-800 w-[90%] md:w-[70%] px-4 py-2 cursor-pointer
                                    hover:text-[var(--main)] transition-colors duration-300 hover:border-[var(--main)]`}
					>
						{loading ? <Loader /> : t('Checkout.checkout')}
					</button>
				</div>
				{error && <p className={'mt-4 text-sm text-red-600'}>{error}</p>}
				{shippingIssue && (
					<p className={'mt-4 text-sm text-red-600'} role={'alert'}>
						{shippingIssue.kind === 'notFound'
							? t('Checkout.addressNotFound')
							: t('Checkout.invalidAddress')}
					</p>
				)}
				{stockIssues && (
					<div className={'mt-4 text-sm text-red-600'} role={'alert'}>
						<p>{t('Checkout.insufficientStock')}</p>
						<ul className={'mt-2 list-disc pl-5'}>
							{stockIssues.map((issue) => {
								const title =
									cart.items.find((item) => item.id === issue.product)?.title ??
									t('Checkout.product');
								const busy = itemLoading === issue.product;
								const actionClass =
									'ml-2 underline cursor-pointer text-black hover:text-[var(--main)] disabled:opacity-50';

								// Guests get no numbers: the backend does not send `available` to them.
								if (issue.available === undefined)
									return (
										<li key={issue.product}>
											{title}: {t('Checkout.notEnoughStock')}
										</li>
									);

								return (
									<li key={issue.product}>
										{title}:{' '}
										{t('Checkout.requested', { count: issue.requested })},{' '}
										{issue.available > 0
											? t('Checkout.availableApprox', {
													count: issue.available,
												})
											: t('Catalog.notAvailable')}
										{issue.available > 0 ? (
											<button
												type={'button'}
												disabled={busy}
												className={actionClass}
												onClick={() =>
													reduceTo(issue.product, issue.available ?? 0)
												}
											>
												{t('Checkout.reduceTo', { count: issue.available })}
											</button>
										) : (
											<button
												type={'button'}
												disabled={busy}
												className={actionClass}
												onClick={() => removeFromOrder(issue.product)}
											>
												{t('Checkout.removeItem')}
											</button>
										)}
									</li>
								);
							})}
						</ul>
					</div>
				)}
			</form>
		</FormProvider>
	);
}
