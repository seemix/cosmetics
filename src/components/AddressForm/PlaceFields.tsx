'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import {
	DELIVERY_TYPES,
	divisionFits,
	type PlaceValues,
	usesDivision,
} from '@/components/AddressForm/addressSchema';
import ChoiceTile from '@/components/ChoiceTile/ChoiceTile';
import FormInput from '@/components/FormInput/FormInput';
import NovaPostAutocomplete from '@/components/NovaPostAutocomplete/NovaPostAutocomplete';
import { searchDivisions, searchSettlements } from '@/lib/api/addresses';
import type { Division, Settlement } from '@/types/address';

const settlementLabel = (s: Settlement) =>
	s.region && s.region !== s.name ? `${s.name}, ${s.region}` : s.name;

/**
 * Nova Post delivery type, settlement and point (or street for a courier);
 * used inside a FormProvider whose values include `PlaceValues`.
 */
export default function PlaceFields({ idPrefix }: { idPrefix: string }) {
	const t = useTranslations('Addresses');
	const {
		register,
		control,
		getValues,
		setValue,
		formState: { errors },
	} = useFormContext<PlaceValues>();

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

	return (
		<>
			<fieldset className={'mt-2 mb-4'}>
				<legend className={'text-sm font-medium mb-2'}>
					{t('deliveryType')}
				</legend>
				<div className={'grid grid-cols-1 md:grid-cols-3 gap-2'}>
					{DELIVERY_TYPES.map((type) => (
						<ChoiceTile
							key={type}
							value={type}
							{...register('deliveryType', {
								onChange: () => {
									if (!divisionFits(getValues('division'), type)) {
										setValue('division', null);
									}
								},
							})}
							label={t(`type.${type}`)}
							checked={deliveryType === type}
						/>
					))}
				</div>
			</fieldset>

			<Controller
				control={control}
				name={'settlement'}
				render={({ field, fieldState }) => (
					<NovaPostAutocomplete<Settlement>
						id={`${idPrefix}-settlement`}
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
							id={`${idPrefix}-division`}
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
				<div className={'grid grid-cols-1 md:grid-cols-6 gap-x-5'}>
					<div className={'md:col-span-3'}>
						<FormInput
							label={t('street')}
							register={register('street')}
							id={`${idPrefix}-street`}
							error={errors.street}
						/>
					</div>
					<FormInput
						label={t('house')}
						register={register('house')}
						id={`${idPrefix}-house`}
						error={errors.house}
					/>
					{/* Wider than the house number so that its label fits on one line. */}
					<div className={'md:col-span-2'}>
						<FormInput
							label={t('apartment')}
							register={register('apartment')}
							id={`${idPrefix}-apartment`}
							error={errors.apartment}
						/>
					</div>
				</div>
			)}
		</>
	);
}
