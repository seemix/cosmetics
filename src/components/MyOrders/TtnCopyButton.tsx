'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

type CopyState = 'idle' | 'copied' | 'failed';

/** Nova Post mark (same as in the admin order list). */
function NovaPostIcon() {
	return (
		<svg viewBox={'0 0 24 24'} width={18} height={18} aria-hidden>
			<rect width={24} height={24} rx={4} fill={'#da291c'} />
			<path
				fill={'#fff'}
				d={
					'M12 3l5 5h-3v3h-4V8H7zM12 21l-5-5h3v-3h4v3h3zM3 12l4-4v8zM21 12l-4 4V8z'
				}
			/>
		</svg>
	);
}

/** Nova Post tracking number of an order; a click copies it. */
export default function TtnCopyButton({ ttn }: { ttn: string }) {
	const t = useTranslations('Shipment');
	const [state, setState] = useState<CopyState>('idle');

	useEffect(() => {
		if (state === 'idle') return;
		const timer = setTimeout(() => setState('idle'), 2000);
		return () => clearTimeout(timer);
	}, [state]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(ttn);
			setState('copied');
		} catch {
			// The clipboard is unavailable (e.g. over http): the number stays on screen to copy by hand.
			setState('failed');
		}
	};

	return (
		<div className={'flex justify-center text-sm'}>
			<div className={'relative'}>
				<button
					type={'button'}
					onClick={() => void copy()}
					title={t('copy')}
					aria-label={`${t('ttn')}: ${ttn}. ${t('copy')}`}
					className={`flex items-center gap-2 text-gray-600 cursor-pointer
                            hover:text-[var(--main)] transition-colors duration-300`}
				>
					<NovaPostIcon />
					<span className={'tracking-wide'}>{ttn}</span>
				</button>
				{/* Outside the flow, so the number stays centred. */}
				<span
					role={'status'}
					className={`absolute left-full top-1/2 -translate-y-1/2 ml-2 whitespace-nowrap text-xs
                                ${state === 'failed' ? 'text-red-600' : 'text-green-700'}`}
				>
					{state === 'copied' && t('copied')}
					{state === 'failed' && t('copyFailed')}
				</span>
			</div>
		</div>
	);
}
