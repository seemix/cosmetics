'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { FiExternalLink, FiRefreshCw } from 'react-icons/fi';
import { novaPostTrackingUrl } from '@/config/novaPost';
import { getShipmentRefreshError, refreshShipment } from '@/lib/api/shipment';
import type { OrderShipment } from '@/types/order';

type Message =
	| 'notFoundYet'
	| 'unavailable'
	| 'unauthorized'
	| 'refreshFailed'
	| null;

/**
 * Nova Post block of an order: the tracking number with a link to the Nova Post tracking page,
 * the current status and a button to update it (F4, F5).
 */
export default function OrderShipmentInfo({
	orderId,
	shipment: initial,
}: {
	orderId: string;
	shipment: OrderShipment;
}) {
	const t = useTranslations('Shipment');
	const locale = useLocale();
	const [shipment, setShipment] = useState(initial);
	const [final, setFinal] = useState(false);
	const [loading, setLoading] = useState(false);
	const [message, setMessage] = useState<Message>(null);
	// The server says the order has no number after all.
	const [hidden, setHidden] = useState(false);

	if (hidden || !shipment.ttn) return null;
	const { ttn } = shipment;

	const refresh = async () => {
		setLoading(true);
		setMessage(null);
		try {
			const { shipment: fresh } = await refreshShipment(orderId, locale);
			setShipment({ ttn: fresh.ttn, statusText: fresh.statusText });
			setFinal(fresh.final);
		} catch (error) {
			const result = getShipmentRefreshError(error);
			switch (result.kind) {
				case 'noTtn':
					setHidden(true);
					break;
				case 'notFoundYet':
					setMessage('notFoundYet');
					if (result.shipment?.statusText) {
						setShipment((prev) => ({
							...prev,
							statusText: result.shipment?.statusText ?? prev.statusText,
						}));
					}
					break;
				case 'unavailable':
					// The saved status stays on screen.
					setMessage('unavailable');
					break;
				case 'unauthorized':
					setMessage('unauthorized');
					break;
				default:
					setMessage('refreshFailed');
			}
		} finally {
			setLoading(false);
		}
	};

	return (
		<div
			className={
				'mx-4 mt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm'
			}
		>
			<div className={'flex flex-col gap-0.5'}>
				<p>
					<span className={'text-gray-500'}>{t('ttn')}:</span>{' '}
					<a
						href={novaPostTrackingUrl(ttn, locale)}
						target={'_blank'}
						rel={'noopener noreferrer'}
						className={
							'inline-flex items-center gap-1 underline hover:text-[var(--main)] transition-colors duration-300'
						}
					>
						{ttn}
						<FiExternalLink size={12} aria-hidden />
					</a>
				</p>
				<p>
					<span className={'text-gray-500'}>{t('status')}:</span>{' '}
					{shipment.statusText ?? (
						<span className={'text-gray-500'}>{t('statusUnknown')}</span>
					)}
				</p>
				{message && (
					<p
						className={
							message === 'notFoundYet' ? 'text-gray-600' : 'text-red-600'
						}
						role={'status'}
					>
						{t(message)}
					</p>
				)}
			</div>
			{!final && (
				<button
					type={'button'}
					onClick={() => void refresh()}
					disabled={loading}
					className={`self-start sm:self-center flex items-center gap-1 border border-gray-300 px-3 py-1
                                cursor-pointer hover:text-[var(--main)] hover:border-[var(--main)]
                                transition-colors duration-300 disabled:opacity-50 disabled:cursor-wait`}
				>
					<FiRefreshCw
						size={14}
						className={loading ? 'animate-spin' : undefined}
						aria-hidden
					/>
					{t('refresh')}
				</button>
			)}
		</div>
	);
}
