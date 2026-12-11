'use client';

import { useLocale, useTranslations } from 'next-intl';
import { FiExternalLink } from 'react-icons/fi';
import { novaPostTrackingUrl } from '@/config/novaPost';
import type { OrderShipment } from '@/types/order';

/**
 * Nova Post block of an order: the tracking number with a link to the Nova Post tracking page
 * and the current status (F4).
 */
export default function OrderShipmentInfo({
	shipment,
}: {
	orderId: string;
	shipment: OrderShipment;
}) {
	const t = useTranslations('Shipment');
	const locale = useLocale();

	if (!shipment.ttn) return null;
	const { ttn } = shipment;

	return (
		<div className={'mx-4 mt-2 flex flex-col gap-0.5 text-sm'}>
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
		</div>
	);
}
