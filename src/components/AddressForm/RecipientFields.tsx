'use client';

import { useTranslations } from 'next-intl';
import { useFormContext } from 'react-hook-form';
import type { RecipientValues } from '@/components/AddressForm/addressSchema';
import FormInput from '@/components/FormInput/FormInput';
import FormPhoneInput from '@/components/FormPhoneInput/FormPhoneInput';

/** Recipient name and phone; used inside a FormProvider whose values include `RecipientValues`. */
export default function RecipientFields({ idPrefix }: { idPrefix: string }) {
	const t = useTranslations('RegisterForm');
	const {
		register,
		formState: { errors },
	} = useFormContext<RecipientValues>();

	return (
		<div className={'grid grid-cols-1 md:grid-cols-3 gap-x-5'}>
			<FormInput
				label={t('name')}
				register={register('firstName')}
				id={`${idPrefix}-firstName`}
				error={errors.firstName}
			/>
			<FormInput
				label={t('surname')}
				register={register('lastName')}
				id={`${idPrefix}-lastName`}
				error={errors.lastName}
			/>
			<FormPhoneInput
				label={t('phone')}
				register={register('phone', {
					onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
						e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
					},
				})}
				id={'phone'}
				error={errors.phone}
			/>
		</div>
	);
}
