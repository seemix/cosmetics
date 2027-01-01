import { getTranslations } from 'next-intl/server';
import { FaChalkboardUser } from 'react-icons/fa6';
import { IoMdHeartEmpty } from 'react-icons/io';
import { LuClipboardList, LuMapPin } from 'react-icons/lu';
import BreadCrumbs from '@/components/BreadCrumbs/BreadCrumbs';
import { Link } from '@/i18n/navigation';

const sections = [
	{ href: '/orders', title: 'orders', Icon: LuClipboardList },
	{ href: '/profile', title: 'profile', Icon: FaChalkboardUser },
	{ href: '/addresses', title: 'addresses', Icon: LuMapPin },
	{ href: '/favorites', title: 'favorites', Icon: IoMdHeartEmpty },
] as const;

export default async function AccountPage() {
	const t = await getTranslations();
	const breadCrumbs = [
		{ id: '0', title: t('StaticPages.Main'), href: '/' },
		{ id: '1', title: t('Account.account') },
	];

	return (
		<div
			className={
				'max-w-[1100px] w-full lg:w-[1100px] mx-auto flex flex-col gap-4'
			}
		>
			<BreadCrumbs breadcrumbs={breadCrumbs} />
			<h1 className={'sr-only'}>{t('Account.account')}</h1>
			<ul className={'grid grid-cols-2 md:grid-cols-4 gap-4 p-4'}>
				{sections.map(({ href, title, Icon }) => (
					<li key={href}>
						<Link
							href={href}
							className={`flex flex-col items-center justify-center gap-3 h-full p-6 text-center
                                        border border-gray-200 hover:border-[var(--main)] hover:text-[var(--main)]
                                        hover:shadow-md transition-all duration-300`}
						>
							<Icon size={36} aria-hidden={true} />
							{t(`Account.${title}`)}
						</Link>
					</li>
				))}
			</ul>
		</div>
	);
}
