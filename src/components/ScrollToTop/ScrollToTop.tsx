'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { LuArrowUp } from 'react-icons/lu';

/** The button appears once the page is scrolled further than this, px. */
const SHOW_AFTER = 300;

export default function ScrollToTop() {
	const t = useTranslations('ScrollToTop');
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		const onScroll = () => setVisible(window.scrollY > SHOW_AFTER);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

	return (
		<AnimatePresence>
			{visible && (
				// z-10 keeps it under the header menus and modals; on phones it sits above the bottom bar.
				<motion.button
					type={'button'}
					aria-label={t('label')}
					title={t('label')}
					onClick={scrollToTop}
					initial={{ opacity: 0, y: 12 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: 12 }}
					transition={{ duration: 0.2 }}
					className={`fixed right-4 bottom-24 sm:right-6 sm:bottom-6 z-10 flex items-center justify-center
                                w-11 h-11 bg-white text-black border border-gray-300 shadow-md cursor-pointer
                                hover:border-[var(--main)] hover:text-[var(--main)] transition-colors duration-300`}
				>
					<LuArrowUp size={22} aria-hidden={true} />
				</motion.button>
			)}
		</AnimatePresence>
	);
}
