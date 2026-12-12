import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Brands from '@/components/Brands/Brands';
import BreadCrumbs from '@/components/BreadCrumbs/BreadCrumbs';
import CategoryTiles from '@/components/CatalogStart/CategoryTiles';
import RelatedProducts from '@/components/RelatedProducts/RelatedProducts';
import {
	getActionProducts,
	getBestsellers,
	getBrands,
	getMenu,
} from '@/lib/api/queries';
import { pageMetadata } from '@/lib/seo/metadata';
import type { PageProps } from '@/types/page-props';

export async function generateMetadata(props: PageProps): Promise<Metadata> {
	const { locale } = await props.params;
	const t = await getTranslations('Catalog');
	return pageMetadata({ locale, path: '/catalog', title: t('catalog') });
}

export default async function CatalogPage(props: PageProps) {
	const { locale } = await props.params;
	const t = await getTranslations();

	const [menu, brands, bestsellers, actions] = await Promise.all([
		getMenu(locale),
		getBrands(),
		getBestsellers(locale),
		getActionProducts(locale),
	]);

	const breadCrumbs = [
		{ id: '0', title: t('StaticPages.Main'), href: '/' },
		{ id: '1', title: t('Catalog.catalog') },
	];
	const heading = 'font-semibold text-xl text-center uppercase mb-4';

	return (
		<div className={'w-full min-w-0 max-w-[1100px] p-4 flex flex-col gap-8'}>
			<BreadCrumbs breadcrumbs={breadCrumbs} />
			<h1 className={'sr-only'}>{t('Catalog.catalog')}</h1>
			<CategoryTiles categories={menu.categories} />
			<section>
				<h2 className={heading}>{t('CatalogMenu.brands')}</h2>
				<Brands brands={brands?.docs ?? []} />
			</section>
			{bestsellers.products.length > 0 && (
				<section>
					<h2 className={heading}>{t('CatalogMenu.bestsellers')}</h2>
					<RelatedProducts products={bestsellers.products} labels={false} />
				</section>
			)}
			{actions.products.length > 0 && (
				<section id={'actions'} className={'scroll-mt-24'}>
					<h2 className={heading}>{t('CatalogStart.actions')}</h2>
					<RelatedProducts products={actions.products} labels={true} />
				</section>
			)}
		</div>
	);
}
