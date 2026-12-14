'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

type CopyState = 'idle' | 'copied' | 'failed';

/** Nova Post mark (same as in the admin order list). */
function NovaPostIcon() {
	return (
		<svg viewBox={'40 40 400 400'} width={18} height={18} aria-hidden>
			<rect x={40} y={40} width={400} height={400} rx={64} fill={'#fff'} />
			<path
				fill={'#da291c'}
				d={
					'M205 213v-85h-42l65-65q12-11 24 0l65 65h-42v85zM205 267v85h-42l65 65q12 11 24 0l65-65h-42v-85zM128 173v134l-61-56q-11-11 0-22zM352 173v134l61-56q11-11 0-22z'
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
