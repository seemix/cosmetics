import { getTranslations } from 'next-intl/server';

import BreadCrumbs from '@/components/BreadCrumbs/BreadCrumbs';
import MyOrders from '@/components/MyOrders/MyOrders';
import Pagination from '@/components/Pagination/Pagination';
import { getMyOrders } from '@/lib/api/queries';
import { firstParam, type PageProps } from '@/types/page-props';

export default async function OrdersPage(props: PageProps) {
	const { locale } = await props.params;
	const searchParams = await props.searchParams;
	const t = await getTranslations('Account');
	const breadCrumbs = [
		{ id: '0', title: t('account'), href: '/account' },
		{ id: '1', title: t('orders') },
	];
	const { orders, pagination } = await getMyOrders(
		locale,
		firstParam(searchParams.page),
	);

	return (
		<div
			className={
				'max-w-[1100px] w-full lg:w-[1100px] mx-auto flex flex-col gap-4'
			}
		>
			<BreadCrumbs breadcrumbs={breadCrumbs} />
			<MyOrders orders={orders} />
			{pagination.totalPages > 1 && <Pagination pagination={pagination} />}
		</div>
	);
}
