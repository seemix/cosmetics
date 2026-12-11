'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi';
import AddressForm from '@/components/AddressForm/AddressForm';
import { usesDivision } from '@/components/AddressForm/addressSchema';
import Loader from '@/components/Loader/Loader';
import {
	deleteAddress,
	fetchAddresses,
	MAX_ADDRESSES,
} from '@/lib/api/addresses';
import { useAuthStore } from '@/stores/auth.store';
import type { Address } from '@/types/address';

/** Where the parcel goes: the point for a branch or postomat, the street for a courier. */
function placeOf(address: Address): string {
	if (usesDivision(address.deliveryType)) return address.division?.name ?? '';
	const street = [address.street, address.house].filter(Boolean).join(' ');
	return address.apartment ? `${street}, ${address.apartment}` : street;
}

export default function MyAddresses() {
	const t = useTranslations('Addresses');
	const userId = useAuthStore((s) => s.user?.id);
	const [addresses, setAddresses] = useState<Address[] | null>(null);
	const [loadError, setLoadError] = useState(false);
	// 'new' — the add form is open; an address — it is being edited.
	const [editing, setEditing] = useState<'new' | Address | null>(null);
	const [confirmId, setConfirmId] = useState<string | null>(null);
	const [deletingId, setDeletingId] = useState<string | null>(null);
	const [deleteError, setDeleteError] = useState(false);

	const load = useCallback(async () => {
		if (!userId) return;
		setLoadError(false);
		try {
			setAddresses(await fetchAddresses(userId));
		} catch (error) {
			console.error(error);
			setLoadError(true);
		}
	}, [userId]);

	useEffect(() => {
		void load();
	}, [load]);

	const remove = async (id: string) => {
		setDeletingId(id);
		setDeleteError(false);
		try {
			await deleteAddress(id);
			setAddresses((prev) => prev?.filter((a) => a.id !== id) ?? null);
			if (editing !== 'new' && editing?.id === id) setEditing(null);
		} catch (error) {
			console.error(error);
			setDeleteError(true);
		} finally {
			setDeletingId(null);
			setConfirmId(null);
		}
	};

	const onSaved = (saved: Address) => {
		setAddresses((prev) => {
			const list = prev ?? [];
			return list.some((a) => a.id === saved.id)
				? list.map((a) => (a.id === saved.id ? saved : a))
				: [...list, saved];
		});
		setEditing(null);
	};

	if (loadError) {
		return (
			<div className={'text-center py-10'}>
				<p className={'text-red-600 mb-3'}>{t('listFailed')}</p>
				<button
					type={'button'}
					onClick={() => void load()}
					className={'underline cursor-pointer hover:text-[var(--main)]'}
				>
					{t('retry')}
				</button>
			</div>
		);
	}

	if (!addresses) {
		return (
			<div className={'py-10'}>
				<Loader />
			</div>
		);
	}

	const limitReached = addresses.length >= MAX_ADDRESSES;

	return (
		<div className={'w-full max-w-2xl mx-auto px-3 flex flex-col gap-4 my-2'}>
			<div className={'flex flex-wrap items-center justify-between gap-3'}>
				<h1 className={'text-xl font-medium'}>
					{t('title')}{' '}
					<span className={'text-sm text-gray-500'}>
						{t('count', { count: addresses.length, max: MAX_ADDRESSES })}
					</span>
				</h1>
				<button
					type={'button'}
					onClick={() => setEditing('new')}
					disabled={limitReached || editing !== null}
					className={`flex items-center gap-2 border border-gray-800 px-4 py-2 text-sm cursor-pointer
                                hover:text-[var(--main)] hover:border-[var(--main)] transition-colors duration-300
                                disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:text-inherit
                                disabled:hover:border-gray-800`}
				>
					<FiPlus size={16} />
					{t('add')}
				</button>
			</div>

			{limitReached && (
				<p className={'text-sm text-gray-600'}>{t('limitReached')}</p>
			)}

			{editing === 'new' && (
				<AddressForm
					onSaved={onSaved}
					onCancel={() => setEditing(null)}
					onLimit={() => void load()}
				/>
			)}

			{addresses.length === 0 && editing === null && (
				<p
					className={
						'text-center text-gray-500 py-10 border border-dashed border-gray-300'
					}
				>
					{t('empty')}
				</p>
			)}

			{deleteError && (
				<p className={'text-sm text-red-600'}>{t('deleteFailed')}</p>
			)}

			<ul className={'flex flex-col gap-3'}>
				{addresses.map((address) =>
					editing !== 'new' && editing?.id === address.id ? (
						<li key={address.id}>
							<AddressForm
								address={address}
								onSaved={onSaved}
								onCancel={() => setEditing(null)}
								onLimit={() => void load()}
							/>
						</li>
					) : (
						<li
							key={address.id}
							className={
								'border border-gray-200 p-4 flex flex-col sm:flex-row sm:justify-between gap-3'
							}
						>
							<div className={'text-sm flex flex-col gap-1'}>
								{address.label && (
									<p className={'font-medium text-base'}>{address.label}</p>
								)}
								<p>
									<span className={'text-gray-500'}>
										{t(`type.${address.deliveryType}`)}:
									</span>{' '}
									{[address.settlement?.name, placeOf(address)]
										.filter(Boolean)
										.join(', ')}
								</p>
								{usesDivision(address.deliveryType) &&
									address.division?.address && (
										<p className={'text-xs text-gray-500'}>
											{address.division.address}
										</p>
									)}
								<p className={'text-gray-600'}>
									{address.firstName} {address.lastName}, {address.phone}
								</p>
							</div>

							{confirmId === address.id ? (
								<div className={'flex items-center gap-3 text-sm shrink-0'}>
									<span>{t('confirmDelete')}</span>
									<button
										type={'button'}
										onClick={() => void remove(address.id)}
										disabled={deletingId === address.id}
										className={'text-red-600 underline cursor-pointer'}
									>
										{deletingId === address.id ? <Loader /> : t('confirmYes')}
									</button>
									<button
										type={'button'}
										onClick={() => setConfirmId(null)}
										className={'underline cursor-pointer'}
									>
										{t('cancel')}
									</button>
								</div>
							) : (
								<div className={'flex items-start gap-4 text-sm shrink-0'}>
									<button
										type={'button'}
										onClick={() => setEditing(address)}
										disabled={editing !== null}
										className={`flex items-center gap-1 cursor-pointer hover:text-[var(--main)]
                                                    transition-colors duration-300 disabled:opacity-40 disabled:cursor-not-allowed`}
									>
										<FiEdit2 size={14} />
										{t('edit')}
									</button>
									<button
										type={'button'}
										onClick={() => setConfirmId(address.id)}
										className={`flex items-center gap-1 cursor-pointer hover:text-red-600
                                                    transition-colors duration-300`}
									>
										<FiTrash2 size={14} />
										{t('delete')}
									</button>
								</div>
							)}
						</li>
					),
				)}
			</ul>
		</div>
	);
}
