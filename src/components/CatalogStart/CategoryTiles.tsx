import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { IMenuItem } from '@/types/catalog-menu';

/** Плитки кореневих категорій із посиланнями на підкатегорії. */
export default function CategoryTiles({
	categories,
}: {
	categories: IMenuItem[];
}) {
	const t = useTranslations('CatalogStart');
	if (categories.length === 0) return null;

	return (
		<section>
			<h2 className={'font-semibold text-xl text-center uppercase mb-4'}>
				{t('categories')}
			</h2>
			<ul className={'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'}>
				{categories.map((category) => (
					<li
						key={category.id}
						className={`bg-white shadow-[0_2px_12px_rgba(0,0,0,0.1)] p-6
						            border-t-4 border-[var(--main)]`}
					>
						<h3 className={'text-base font-semibold uppercase mb-3'}>
							{category.uri ? (
								<Link
									href={category.uri}
									className={'hover:text-[var(--main)] transition-colors'}
								>
									{category.title}
								</Link>
							) : (
								category.title
							)}
						</h3>
						<ul className={'flex flex-wrap gap-2'}>
							{(category.sub ?? []).map((child) => (
								<li key={child.id}>
									<Link
										href={child.uri}
										className={`block border border-gray-300 px-3 py-1.5 text-sm
										            hover:border-[var(--black)] transition-colors`}
									>
										{child.title}
									</Link>
								</li>
							))}
						</ul>
					</li>
				))}
			</ul>
		</section>
	);
}
