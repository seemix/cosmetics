import { getTranslations } from 'next-intl/server';
import BreadCrumbs from '@/components/BreadCrumbs/BreadCrumbs';
import MyAddresses from '@/components/MyAddresses/MyAddresses';

export default async function AddressesPage() {
	const t = await getTranslations('Account');
	const breadCrumbs = [
		{ id: '0', title: t('account'), href: '/account' },
		{ id: '1', title: t('addresses') },
	];

	return (
		<div
			className={
				'max-w-[1100px] w-full lg:w-[1100px] mx-auto flex flex-col gap-4'
			}
		>
			<BreadCrumbs breadcrumbs={breadCrumbs} />
			<MyAddresses />
		</div>
	);
}
