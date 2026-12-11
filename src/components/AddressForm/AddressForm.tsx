'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import {
	type AddressFormData,
	addressSchema,
	addressToForm,
	emptyAddressForm,
	formToAddress,
} from '@/components/AddressForm/addressSchema';
import PlaceFields from '@/components/AddressForm/PlaceFields';
import RecipientFields from '@/components/AddressForm/RecipientFields';
import FormInput from '@/components/FormInput/FormInput';
import Loader from '@/components/Loader/Loader';
import {
	createAddress,
	getAddressSaveError,
	updateAddress,
} from '@/lib/api/addresses';
import type { Address } from '@/types/address';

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

export default function AddressForm({
	address,
	onSaved,
	onCancel,
	onLimit,
}: AddressFormProps) {
	const t = useTranslations('Addresses');
	const tValidation = useTranslations('Validation');
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const form = useForm<AddressFormData>({
		defaultValues: address ? addressToForm(address) : emptyAddressForm,
		resolver: zodResolver(addressSchema(tValidation)),
		mode: 'onSubmit',
	});
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors },
	} = form;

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
		<FormProvider {...form}>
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
				<RecipientFields idPrefix={'address'} />
				<PlaceFields idPrefix={'address'} />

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
		</FormProvider>
	);
}
