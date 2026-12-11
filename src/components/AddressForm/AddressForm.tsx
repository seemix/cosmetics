'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
	type AddressFormData,
	addressSchema,
	addressToForm,
	DELIVERY_TYPES,
	divisionFits,
	emptyAddressForm,
	formToAddress,
	usesDivision,
} from '@/components/AddressForm/addressSchema';
import FormInput from '@/components/FormInput/FormInput';
import FormPhoneInput from '@/components/FormPhoneInput/FormPhoneInput';
import Loader from '@/components/Loader/Loader';
import NovaPostAutocomplete from '@/components/NovaPostAutocomplete/NovaPostAutocomplete';
import {
	createAddress,
	getAddressSaveError,
	searchDivisions,
	searchSettlements,
	updateAddress,
} from '@/lib/api/addresses';
import type { Address, Division, Settlement } from '@/types/address';

type AddressFormProps = {
	/** Address being edited; a new one is created without it. */
	address?: Address;
	onSaved: (address: Address) => void;
	onCancel: () => void;
	/** The server refused a new address: the customer already has three. */
	onLimit: () => void;
};

/** Form fields the server may name in a validation error (`division.ref` → `division`). */
const FORM_FIELDS = new Set<string>(Object.keys(emptyAddressForm));

const settlementLabel = (s: Settlement) =>
	s.region && s.region !== s.name ? `${s.name}, ${s.region}` : s.name;

export default function AddressForm({
	address,
	onSaved,
	onCancel,
	onLimit,
}: AddressFormProps) {
	const t = useTranslations('Addresses');
	const tForm = useTranslations('RegisterForm');
	const tValidation = useTranslations('Validation');
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const {
		register,
		control,
		handleSubmit,
		getValues,
		setValue,
		setError,
		formState: { errors },
	} = useForm<AddressFormData>({
		defaultValues: address ? addressToForm(address) : emptyAddressForm,
		resolver: zodResolver(addressSchema(tValidation)),
		mode: 'onSubmit',
	});

	const deliveryType = useWatch({ control, name: 'deliveryType' });
	const settlement = useWatch({ control, name: 'settlement' });
	const settlementRef = settlement?.ref;
	const divisionType = usesDivision(deliveryType) ? deliveryType : null;

	const findDivisions = useCallback(
		(q: string, signal: AbortSignal) =>
			settlementRef && divisionType
				? searchDivisions(
						{ settlementRef, type: divisionType, q: q || undefined },
						signal,
					)
				: Promise.resolve([]),
		[settlementRef, divisionType],
	);

	const onSubmit = async (data: AddressFormData) => {
		setSaving(true);
		setFormError(null);
		try {
			const body = formToAddress(data);
			const saved = address
				? await updateAddress(address.id, body)
				: await createAddress(body);
			onSaved(saved);
		} catch (error) {
			const result = getAddressSaveError(error);
			if (result.kind === 'limit') {
				setFormError(t('limitReached'));
				onLimit();
			} else if (result.kind === 'validation') {
				for (const path of result.paths) {
					const field = path.split('.')[0];
					if (FORM_FIELDS.has(field)) {
						setError(field as keyof AddressFormData, {
							message: tValidation('incorrectFormat'),
						});
					}
				}
				setFormError(t('checkFields'));
			} else {
				setFormError(t('saveFailed'));
			}
		} finally {
			setSaving(false);
		}
	};

	return (
		<form
			onSubmit={handleSubmit(onSubmit)}
			noValidate
			className={'border border-gray-200 p-4 sm:p-6 flex flex-col gap-2'}
		>
			<h2 className={'text-lg font-medium mb-2'}>
				{address ? t('editAddress') : t('newAddress')}
			</h2>

			<FormInput
				label={t('label')}
				register={register('label')}
				id={'address-label'}
				error={errors.label}
			/>

			<p className={'text-sm font-medium mt-2'}>{t('recipient')}</p>
			<div className={'grid grid-cols-1 md:grid-cols-3 gap-x-5'}>
				<FormInput
					label={tForm('name')}
					register={register('firstName')}
					id={'address-firstName'}
					error={errors.firstName}
				/>
				<FormInput
					label={tForm('surname')}
					register={register('lastName')}
					id={'address-lastName'}
					error={errors.lastName}
				/>
				<FormPhoneInput
					label={tForm('phone')}
					register={register('phone', {
						onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
							e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
						},
					})}
					id={'phone'}
					error={errors.phone}
				/>
			</div>

			<fieldset className={'mt-2 mb-4'}>
				<legend className={'text-sm font-medium mb-2'}>
					{t('deliveryType')}
				</legend>
				<div className={'flex flex-wrap gap-x-6 gap-y-2'}>
					{DELIVERY_TYPES.map((type) => (
						<label
							key={type}
							className={'flex items-center gap-2 text-sm cursor-pointer'}
						>
							<input
								type={'radio'}
								value={type}
								{...register('deliveryType', {
									onChange: () => {
										if (!divisionFits(getValues('division'), type)) {
											setValue('division', null);
										}
									},
								})}
							/>
							{t(`type.${type}`)}
						</label>
					))}
				</div>
			</fieldset>

			<Controller
				control={control}
				name={'settlement'}
				render={({ field, fieldState }) => (
					<NovaPostAutocomplete<Settlement>
						id={'address-settlement'}
						label={t('settlement')}
						placeholder={t('settlementPlaceholder')}
						value={field.value}
						onChange={(value) => {
							if (value?.ref !== field.value?.ref) setValue('division', null);
							field.onChange(value);
						}}
						search={searchSettlements}
						getKey={(item) => item.ref}
						getLabel={settlementLabel}
						renderOption={(item) => (
							<>
								{item.name}
								{item.region && item.region !== item.name && (
									<span className={'text-gray-500'}>, {item.region}</span>
								)}
							</>
						)}
						error={fieldState.error?.message}
					/>
				)}
			/>

			{divisionType ? (
				<Controller
					control={control}
					name={'division'}
					render={({ field, fieldState }) => (
						<NovaPostAutocomplete<Division>
							key={divisionType}
							id={'address-division'}
							label={t(`division.${divisionType}`)}
							placeholder={
								settlementRef
									? t('divisionPlaceholder')
									: t('chooseSettlementFirst')
							}
							disabled={!settlementRef}
							searchEmpty
							value={field.value}
							onChange={field.onChange}
							search={findDivisions}
							getKey={(item) => item.ref}
							getLabel={(item) => item.name}
							renderOption={(item) => (
								<div className={'flex flex-col'}>
									<span>
										{item.name}
										{divisionType === 'warehouse' && (
											<span
												className={
													'ml-2 text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600'
												}
											>
												{t(`category.${item.category}`)}
											</span>
										)}
									</span>
									{item.address && (
										<span className={'text-xs text-gray-500'}>
											{item.address}
										</span>
									)}
								</div>
							)}
							error={fieldState.error?.message}
						/>
					)}
				/>
			) : (
				<div className={'grid grid-cols-1 md:grid-cols-4 gap-x-5'}>
					<div className={'md:col-span-2'}>
						<FormInput
							label={t('street')}
							register={register('street')}
							id={'address-street'}
							error={errors.street}
						/>
					</div>
					<FormInput
						label={t('house')}
						register={register('house')}
						id={'address-house'}
						error={errors.house}
					/>
					<FormInput
						label={t('apartment')}
						register={register('apartment')}
						id={'address-apartment'}
						error={errors.apartment}
					/>
				</div>
			)}

			{formError && <p className={'text-sm text-red-600'}>{formError}</p>}

			<div className={'flex flex-col sm:flex-row gap-3 mt-2'}>
				<button
					type={'submit'}
					disabled={saving}
					className={`border border-gray-800 px-6 py-2 cursor-pointer sm:min-w-40
                                hover:text-[var(--main)] transition-colors duration-300 hover:border-[var(--main)]`}
				>
					{saving ? <Loader /> : t('save')}
				</button>
				<button
					type={'button'}
					onClick={onCancel}
					disabled={saving}
					className={
						'px-6 py-2 cursor-pointer text-gray-600 hover:text-[var(--main)] transition-colors duration-300'
					}
				>
					{t('cancel')}
				</button>
			</div>
		</form>
	);
}
