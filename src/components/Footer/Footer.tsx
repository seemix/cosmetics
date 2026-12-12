import { getTranslations } from 'next-intl/server';
import { FaInstagram, FaPhoneSquareAlt, FaTelegramPlane } from 'react-icons/fa';
import { assets } from '@/config/assets';
import { Link } from '@/i18n/navigation';

export default async function Footer() {
	const t = await getTranslations();

	return (
		<footer className={'w-full bg-foreground pb-25 sm:pb-0'}>
			<div
				className={`p-5 text-sm flex flex-wrap gap-3 max-w-[1100px] text-gray-600
                            justify-evenly mx-auto tracking-tight font-(family-name:--font-roboto)`}
			>
				<div className={'flex flex-col gap-2 p-2'}>
					<p className={'tracking-normal uppercase mb-3'}>{t('Footer.info')}</p>
					<Link
						href={'/pages/about-us'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('StaticPages.About')}
					</Link>
					<Link
						href={'/pages/payment-and-delivery'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('StaticPages.PaymentAndDelivery')}
					</Link>
					<Link
						href={'/pages/partnership'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('StaticPages.Partnership')}
					</Link>
				</div>
				<div className={'flex flex-col gap-2 p-2'}>
					<p className={'tracking-normal uppercase mb-3'}>{t('Footer.more')}</p>
					<Link
						href={'/news'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('StaticPages.News')}
					</Link>
					<Link
						href={'/orders'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('Footer.ordersHistory')}
					</Link>
					<Link
						href={'/favorites'}
						className={`hover:text-[var(--main)] transition-colors duration-300`}
					>
						{t('Account.favorites')}
					</Link>
				</div>
				<div className={'flex flex-col gap-2 p-2'}>
					<p className={'tracking-normal uppercase mb-3'}>
						{t('Header.contacts')}
					</p>
					<a
						href={`tel:${assets.phone}`}
						className={`text-dark flex items-center text-sm transition-colors duration-300 
                                            hover:text-[var(--main)]`}
					>
						<FaPhoneSquareAlt className={'w-9 sm:w-5 h-auto mr-1'} />
						<p>{assets.phone}</p>
					</a>
					<a
						href={assets.telegramLink}
						className={
							'flex transition-colors duration-300 hover:text-[var(--main)] text-dark items-center'
						}
					>
						<FaTelegramPlane className={'w-9 sm:w-5 h-auto lg:w-4 mt-0 mr-2'} />
						Telegram
					</a>
					<a
						href={assets.instagramLink}
						className={`flex transition-colors duration-300 hover:text-[var(--main)] text-dark items-center`}
					>
						<FaInstagram className={'w-9 sm:w-5 h-auto animate-fade-in mr-1'} />{' '}
						Instagram
					</a>
				</div>
			</div>
			<div
				className={
					'p-1 bg-foreground flex justify-center text-gray-500 text-[.7em]'
				}
			>
				Next Level Shop © {new Date().getFullYear()}
			</div>
		</footer>
	);
}
